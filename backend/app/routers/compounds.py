from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional

from app.database import get_db
from app.models import ChemicalCompound
from app.schemas import ChemicalCompoundResponse

router = APIRouter(prefix="/api/compounds", tags=["compounds"])


@router.get("", response_model=List[ChemicalCompoundResponse])
def get_compounds(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    keyword: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get chemical compounds with optional filtering."""
    query = db.query(ChemicalCompound)

    if keyword:
        query = query.filter(
            (ChemicalCompound.name.contains(keyword)) |
            (ChemicalCompound.synonyms.contains(keyword))
        )

    compounds = query.order_by(desc(ChemicalCompound.created_at)).offset(skip).limit(limit).all()
    return compounds


@router.get("/search")
async def search_compound(
    name: str = Query(..., description="Compound name to search"),
    db: Session = Depends(get_db)
):
    """Search for a compound by name in PubChem."""
    from app.scrapers.chemistry import ChemistryScraper

    scraper = ChemistryScraper()
    try:
        compound = await scraper.get_compound_by_name(name)
        if compound:
            # Save to database
            existing = db.query(ChemicalCompound).filter(
                ChemicalCompound.cid == compound.get("cid")
            ).first()

            if not existing:
                db_compound = ChemicalCompound(**compound)
                db.add(db_compound)
                db.commit()

            return {"found": True, "data": compound}
        return {"found": False, "data": None}
    finally:
        await scraper.close()


@router.get("/count")
def get_compounds_count(
    keyword: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get total count of compounds."""
    query = db.query(ChemicalCompound)
    if keyword:
        query = query.filter(ChemicalCompound.name.contains(keyword))
    return {"count": query.count()}