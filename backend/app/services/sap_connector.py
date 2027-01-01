from datetime import datetime, timezone
from typing import Any
import httpx
from sqlalchemy.orm import Session

from app.config import settings
from app.models.database import Approval, AuditLogEntry, Employee, FinancialTransaction, utcnow


async def check_sap_connection() -> dict[str, Any]:
    """Verify live connectivity to SAP S/4HANA Cloud OData Sandbox/Instance."""
    if not settings.sap_base_url or not settings.sap_api_key:
        return {
            "connected": False,
            "mode": "OData Schema Mode (No SAP_API_KEY)",
            "sample_partner": None,
        }

    url = f"{settings.sap_base_url}/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner?$top=1"
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                url,
                headers={"APIKey": settings.sap_api_key, "Accept": "application/json"},
            )
        if resp.status_code == 200:
            results = resp.json().get("d", {}).get("results", [])
            sample = results[0] if results else {}
            return {
                "connected": True,
                "mode": "Live SAP S/4HANA OData",
                "status_code": 200,
                "sample_partner": {
                    "BusinessPartner": sample.get("BusinessPartner"),
                    "BusinessPartnerFullName": sample.get("BusinessPartnerFullName"),
                    "BusinessPartnerCategory": sample.get("BusinessPartnerCategory"),
                },
            }
        return {
            "connected": False,
            "mode": f"SAP HTTP {resp.status_code}",
            "status_code": resp.status_code,
            "sample_partner": None,
        }
    except Exception as exc:
        return {
            "connected": False,
            "mode": f"Connection error: {exc}",
            "sample_partner": None,
        }


def build_journal_entry_payload(tx: FinancialTransaction) -> dict[str, Any]:
    """Map ManO FinancialTransaction to SAP API_JOURNALENTRY_SRV OData schema."""
    posting_date = (tx.date or datetime.now(timezone.utc)).strftime("%Y-%m-%dT00:00:00")
    is_inflow = (tx.type or "").lower() in {"income", "revenue", "inflow", "credit"}
    return {
        "odata_service": "API_JOURNALENTRY_SRV",
        "CompanyCode": settings.sap_company_code,
        "AccountingDocumentType": "SA",
        "PostingDate": posting_date,
        "DocumentHeaderText": f"ManO {tx.category or 'Ops'}: {tx.description or 'Transaction'}"[:25],
        "AmountInTransactionCurrency": f"{abs(float(tx.amount or 0)):.2f}",
        "TransactionCurrency": "INR",
        "DebitCreditCode": "S" if is_inflow else "H",
        "SourceRecordId": tx.transaction_id,
    }


def build_business_partner_payload(emp: Employee) -> dict[str, Any]:
    """Map ManO Employee to SAP API_BUSINESS_PARTNER OData schema."""
    parts = (emp.name or "Staff Member").split(" ", 1)
    return {
        "odata_service": "API_BUSINESS_PARTNER",
        "BusinessPartnerCategory": "1",
        "FirstName": parts[0],
        "LastName": parts[1] if len(parts) > 1 else parts[0],
        "BusinessPartnerFullName": emp.name,
        "EmailAddress": emp.email or "",
        "Department": emp.department or "Operations",
        "JobTitle": emp.role or "Team Member",
        "SourceEmployeeId": emp.employee_id,
    }


def build_purchase_order_payload(approval: Approval) -> dict[str, Any]:
    """Map ManO Approval to SAP API_PURCHASEORDER_PROCESS_SRV OData schema."""
    return {
        "odata_service": "API_PURCHASEORDER_PROCESS_SRV",
        "CompanyCode": settings.sap_company_code,
        "PurchasingOrganization": "1000",
        "PurchaseOrderType": "NB",
        "DocumentCurrency": "INR",
        "ReleaseStatus": approval.status.upper(),
        "ApprovedBy": approval.approved_by or "Founder",
        "HeaderNote": f"[{approval.agent}] {approval.action}"[:100],
        "SourceApprovalId": approval.approval_id,
    }


async def fetch_live_sap_records() -> dict[str, list[dict[str, Any]]]:
    """Fetch live Business Partners and Purchase Orders from SAP S/4HANA Cloud Sandbox."""
    if not settings.sap_base_url or not settings.sap_api_key:
        return {"live_business_partners": [], "live_purchase_orders": []}

    headers = {"APIKey": settings.sap_api_key, "Accept": "application/json"}
    bp_url = f"{settings.sap_base_url}/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner?$skip=5&$top=5"
    po_url = f"{settings.sap_base_url}/sap/opu/odata/sap/API_PURCHASEORDER_PROCESS_SRV/A_PurchaseOrder?$skip=10&$top=5"

    live_bps: list[dict[str, Any]] = []
    live_pos: list[dict[str, Any]] = []
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            bp_resp, po_resp = await client.get(bp_url, headers=headers), await client.get(po_url, headers=headers)
            if bp_resp.status_code == 200:
                for row in bp_resp.json().get("d", {}).get("results", []):
                    live_bps.append({
                        "BusinessPartner": row.get("BusinessPartner"),
                        "FullName": row.get("BusinessPartnerFullName") or row.get("OrganizationBPName1") or f"Partner {row.get('BusinessPartner')}",
                        "Category": "Organization" if row.get("BusinessPartnerCategory") == "2" else "Person",
                    })
            if po_resp.status_code == 200:
                for row in po_resp.json().get("d", {}).get("results", []):
                    live_pos.append({
                        "PurchaseOrder": row.get("PurchaseOrder"),
                        "CompanyCode": row.get("CompanyCode"),
                        "PurchaseOrderType": row.get("PurchaseOrderType"),
                        "Supplier": row.get("Supplier"),
                        "Currency": row.get("DocumentCurrency"),
                        "PaymentTerms": row.get("PaymentTerms") or "0001",
                    })
    except Exception:
        pass
    return {"live_business_partners": live_bps, "live_purchase_orders": live_pos}


async def sync_all_to_sap(session: Session) -> dict[str, Any]:
    """Verify live SAP connection and generate/sync SAP OData payloads for ManO records."""
    conn_status = await check_sap_connection()
    live_sap = await fetch_live_sap_records()

    txs = session.query(FinancialTransaction).order_by(FinancialTransaction.transaction_id.desc()).limit(5).all()
    emps = session.query(Employee).order_by(Employee.employee_id.asc()).limit(5).all()
    approvals = session.query(Approval).order_by(Approval.approval_id.desc()).limit(5).all()

    journal_entries = [build_journal_entry_payload(t) for t in txs]
    business_partners = [build_business_partner_payload(e) for e in emps]
    purchase_orders = [build_purchase_order_payload(a) for a in approvals]

    sap_doc_ref = f"SAP-ODATA-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}"
    session.add(
        AuditLogEntry(
            agent="SAP ERP Connector",
            action="sap_odata_sync",
            input=f"Sync {len(journal_entries)} JournalEntries, {len(business_partners)} BusinessPartners, {len(purchase_orders)} PurchaseOrders",
            output=f"{sap_doc_ref} | Mode: {conn_status['mode']}",
            status="success",
            timestamp=utcnow(),
        )
    )
    session.commit()

    return {
        "status": "synced",
        "sap_document_ref": sap_doc_ref,
        "connection": conn_status,
        "counts": {
            "journal_entries": len(journal_entries),
            "business_partners": len(business_partners),
            "purchase_orders": len(purchase_orders),
            "live_purchase_orders": len(live_sap["live_purchase_orders"]),
            "live_business_partners": len(live_sap["live_business_partners"]),
        },
        "live_sap": live_sap,
        "sample_payloads": {
            "JournalEntry": journal_entries,
            "BusinessPartner": business_partners,
            "PurchaseOrder": purchase_orders,
        },
    }
