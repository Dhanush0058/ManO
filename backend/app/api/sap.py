from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.models.database import get_session
from app.services.sap_connector import check_sap_connection, sync_all_to_sap

router = APIRouter(prefix="/sap", tags=["SAP ERP"])


@router.get("/status")
async def get_sap_status():
    """Check live SAP S/4HANA OData Sandbox connection status."""
    return await check_sap_connection()


@router.post("/sync")
async def run_sap_sync(session: Session = Depends(get_session)):
    """Sync ManO financial transactions, employees, and approvals to SAP OData schemas."""
    return await sync_all_to_sap(session)
