"""Scraper for chemical compounds from PubChem."""
import asyncio
import urllib.parse
from typing import List, Optional

from app.scrapers.base import BaseScraper
from app.models import ChemicalCompound, SessionLocal
from app.config import settings


class ChemistryScraper(BaseScraper):
    def __init__(self, watchlist: List[str] = None):
        super().__init__()
        self.watchlist = watchlist or settings.compound_watchlist
        self.base_url = settings.pubchem_base_url

    async def get_compound_by_name(self, name: str) -> Optional[dict]:
        """Fetch compound information from PubChem by name."""
        url = f"{self.base_url}/compound/name/{urllib.parse.quote(name)}/JSON"
        data = await self.fetch_json(url)

        if not data or "PC_Compounds" not in data or not data["PC_Compounds"]:
            return None

        compound = data["PC_Compounds"][0]
        props = compound.get("props", [])
        atoms = compound.get("atoms", {})
        bonds = compound.get("bonds", {})

        # Extract properties
        molecular_formula = ""
        molecular_weight = None
        synonyms = []

        for prop in props:
            if prop.get("urn", {}).get("label") == "MolecularFormula":
                molecular_formula = prop.get("value", {}).get("s", "")
            elif prop.get("urn", {}).get("label") == "MolecularWeight":
                molecular_weight = prop.get("value", {}).get("f", 0)

        # Get SMILES
        smiles = ""
        if "props" in compound:
            for prop in compound["props"]:
                if prop.get("urn", {}).get("label") == "SMILES":
                    smiles = prop.get("value", {}).get("s", "")
                    break

        # Get CID
        cid = str(compound.get("id", {}).get("pcid", ""))

        return {
            "cid": cid,
            "name": name,
            "smiles": smiles,
            "molecular_formula": molecular_formula,
            "molecular_weight": molecular_weight,
            "synonyms": ", ".join(synonyms[:20]),  # Limit synonyms
        }

    async def get_compound_by_smiles(self, smiles: str) -> Optional[dict]:
        """Fetch compound information from PubChem by SMILES."""
        url = f"{self.base_url}/compound/smiles/{urllib.parse.quote(smiles)}/JSON"
        data = await self.fetch_json(url)

        if not data or "PC_Compounds" not in data or not data["PC_Compounds"]:
            return None

        compound = data["PC_Compounds"][0]
        cid = str(compound.get("id", {}).get("pcid", ""))

        return {
            "cid": cid,
            "name": "",
            "smiles": smiles,
            "molecular_formula": "",
            "molecular_weight": None,
            "synonyms": "",
        }

    async def search_compounds(self, names: List[str] = None) -> List[dict]:
        """Search PubChem for multiple compounds."""
        names = names or self.watchlist
        compounds = []

        for name in names:
            compound = await self.get_compound_by_name(name)
            if compound and compound.get("cid"):
                compounds.append(compound)
            await asyncio.sleep(0.5)  # Rate limiting

        return compounds

    async def scrape_all(self) -> List[dict]:
        """Scrape all compounds in watchlist."""
        return await self.search_compounds()

    def save_compounds(self, compounds: List[dict]) -> int:
        """Save compounds to database, avoiding duplicates."""
        db = SessionLocal()
        saved_count = 0

        try:
            for compound_data in compounds:
                # Check for duplicate by CID or name
                existing = db.query(ChemicalCompound).filter(
                    (ChemicalCompound.cid == compound_data.get("cid")) |
                    (ChemicalCompound.name == compound_data.get("name"))
                ).first()

                if not existing:
                    compound = ChemicalCompound(**compound_data)
                    db.add(compound)
                    saved_count += 1

            db.commit()
        except Exception as e:
            db.rollback()
            print(f"Error saving compounds: {e}")
        finally:
            db.close()

        return saved_count