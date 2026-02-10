from fastapi import APIRouter, HTTPException, Header
from app.models.schemas import (
    ProcessRequest, ProcessResponse,
    EntryCreate, EntryUpdate, EntryResponse,
    BulletCreate, BulletResponse, BulletUpdate,
    TranscriptResponse
)
from app.services.ai_processor import process_transcript
from app.services.supabase import supabase
from datetime import date
from uuid import UUID


router = APIRouter(prefix="/entries", tags=["entries"])


def get_user_id(authorization: str = Header(...)) -> str:
    """Extract user ID from Supabase JWT token."""
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization header")

    token = authorization.split(" ")[1]
    try:
        user = supabase.auth.get_user(token)
        if user is None or user.user is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return str(user.user.id)
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))


@router.post("/process", response_model=ProcessResponse)
async def process(request: ProcessRequest):
    """Process a transcript into bullet points using AI."""
    bullets = await process_transcript(request.transcript, request.question_type)
    return ProcessResponse(bullets=bullets)


@router.post("", response_model=EntryResponse)
async def create_entry(entry: EntryCreate, authorization: str = Header(...)):
    """Create a new entry with bullets and transcripts."""
    user_id = get_user_id(authorization)

    # Create entry
    entry_result = supabase.table("entries").insert({
        "user_id": user_id,
        "date": entry.date.isoformat()
    }).execute()

    if not entry_result.data:
        raise HTTPException(status_code=500, detail="Failed to create entry")

    entry_id = entry_result.data[0]["id"]

    # Insert bullets
    if entry.bullets:
        bullets_data = [
            {
                "entry_id": entry_id,
                "type": b.type,
                "content": b.content,
                "position": b.position or idx
            }
            for idx, b in enumerate(entry.bullets)
        ]
        supabase.table("bullets").insert(bullets_data).execute()

    # Insert transcripts
    if entry.transcripts:
        transcripts_data = [
            {
                "entry_id": entry_id,
                "type": t.type,
                "content": t.content
            }
            for t in entry.transcripts
        ]
        supabase.table("transcripts").insert(transcripts_data).execute()

    # Fetch complete entry
    return await get_entry(entry.date.isoformat(), authorization)


@router.get("", response_model=list[EntryResponse])
async def get_entries(month: str, authorization: str = Header(...)):
    """Get all entries for a month. Format: YYYY-MM"""
    user_id = get_user_id(authorization)

    # Parse month to get date range
    year, month_num = map(int, month.split("-"))
    start_date = date(year, month_num, 1)
    if month_num == 12:
        end_date = date(year + 1, 1, 1)
    else:
        end_date = date(year, month_num + 1, 1)

    # Fetch entries
    entries_result = supabase.table("entries")\
        .select("*")\
        .eq("user_id", user_id)\
        .gte("date", start_date.isoformat())\
        .lt("date", end_date.isoformat())\
        .execute()

    if not entries_result.data:
        return []

    entries = []
    for entry_data in entries_result.data:
        # Fetch bullets for this entry
        bullets_result = supabase.table("bullets")\
            .select("*")\
            .eq("entry_id", entry_data["id"])\
            .order("type")\
            .order("position")\
            .execute()

        entries.append(EntryResponse(
            id=entry_data["id"],
            date=entry_data["date"],
            bullets=[BulletResponse(**b) for b in (bullets_result.data or [])],
            transcripts=None,  # Don't include transcripts in list view
            created_at=entry_data["created_at"],
            updated_at=entry_data["updated_at"]
        ))

    return entries


@router.get("/{entry_date}", response_model=EntryResponse)
async def get_entry(entry_date: str, authorization: str = Header(...)):
    """Get a single entry by date. Format: YYYY-MM-DD"""
    user_id = get_user_id(authorization)

    # Fetch entry
    entry_result = supabase.table("entries")\
        .select("*")\
        .eq("user_id", user_id)\
        .eq("date", entry_date)\
        .execute()

    if not entry_result.data:
        raise HTTPException(status_code=404, detail="Entry not found")

    entry_data = entry_result.data[0]

    # Fetch bullets
    bullets_result = supabase.table("bullets")\
        .select("*")\
        .eq("entry_id", entry_data["id"])\
        .order("type")\
        .order("position")\
        .execute()

    # Fetch transcripts
    transcripts_result = supabase.table("transcripts")\
        .select("*")\
        .eq("entry_id", entry_data["id"])\
        .execute()

    return EntryResponse(
        id=entry_data["id"],
        date=entry_data["date"],
        bullets=[BulletResponse(**b) for b in (bullets_result.data or [])],
        transcripts=[TranscriptResponse(**t) for t in (transcripts_result.data or [])],
        created_at=entry_data["created_at"],
        updated_at=entry_data["updated_at"]
    )


@router.put("/{entry_date}", response_model=EntryResponse)
async def update_entry(entry_date: str, update: EntryUpdate, authorization: str = Header(...)):
    """Update an entry's bullets."""
    user_id = get_user_id(authorization)

    # Get existing entry
    entry_result = supabase.table("entries")\
        .select("*")\
        .eq("user_id", user_id)\
        .eq("date", entry_date)\
        .execute()

    if not entry_result.data:
        raise HTTPException(status_code=404, detail="Entry not found")

    entry_id = entry_result.data[0]["id"]

    # Replace bullets if provided
    if update.bullets is not None:
        # Delete existing bullets
        supabase.table("bullets").delete().eq("entry_id", entry_id).execute()

        # Insert new bullets
        if update.bullets:
            bullets_data = [
                {
                    "entry_id": entry_id,
                    "type": b.type,
                    "content": b.content,
                    "position": b.position or idx
                }
                for idx, b in enumerate(update.bullets)
            ]
            supabase.table("bullets").insert(bullets_data).execute()

    # Update entry timestamp
    supabase.table("entries").update({"updated_at": "now()"}).eq("id", entry_id).execute()

    return await get_entry(entry_date, authorization)


@router.delete("/{entry_date}")
async def delete_entry(entry_date: str, authorization: str = Header(...)):
    """Delete an entry and all its bullets/transcripts."""
    user_id = get_user_id(authorization)

    result = supabase.table("entries")\
        .delete()\
        .eq("user_id", user_id)\
        .eq("date", entry_date)\
        .execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Entry not found")

    return {"message": "Entry deleted"}


# === Individual bullet operations ===

@router.post("/{entry_date}/bullets", response_model=BulletResponse)
async def add_bullet(entry_date: str, bullet: BulletCreate, authorization: str = Header(...)):
    """Add a single bullet to an entry."""
    user_id = get_user_id(authorization)

    # Get entry
    entry_result = supabase.table("entries")\
        .select("id")\
        .eq("user_id", user_id)\
        .eq("date", entry_date)\
        .execute()

    if not entry_result.data:
        raise HTTPException(status_code=404, detail="Entry not found")

    entry_id = entry_result.data[0]["id"]

    # Get max position for this type
    position_result = supabase.table("bullets")\
        .select("position")\
        .eq("entry_id", entry_id)\
        .eq("type", bullet.type)\
        .order("position", desc=True)\
        .limit(1)\
        .execute()

    max_position = position_result.data[0]["position"] if position_result.data else -1
    new_position = bullet.position if bullet.position is not None else max_position + 1

    # Insert bullet
    result = supabase.table("bullets").insert({
        "entry_id": entry_id,
        "type": bullet.type,
        "content": bullet.content,
        "position": new_position
    }).execute()

    return BulletResponse(**result.data[0])


@router.put("/{entry_date}/bullets/{bullet_id}", response_model=BulletResponse)
async def update_bullet(entry_date: str, bullet_id: UUID, update: BulletUpdate, authorization: str = Header(...)):
    """Update a single bullet."""
    user_id = get_user_id(authorization)

    # Verify entry ownership
    entry_result = supabase.table("entries")\
        .select("id")\
        .eq("user_id", user_id)\
        .eq("date", entry_date)\
        .execute()

    if not entry_result.data:
        raise HTTPException(status_code=404, detail="Entry not found")

    # Update bullet
    update_data = {}
    if update.content is not None:
        update_data["content"] = update.content
    if update.position is not None:
        update_data["position"] = update.position

    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    result = supabase.table("bullets")\
        .update(update_data)\
        .eq("id", str(bullet_id))\
        .execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Bullet not found")

    return BulletResponse(**result.data[0])


@router.delete("/{entry_date}/bullets/{bullet_id}")
async def delete_bullet(entry_date: str, bullet_id: UUID, authorization: str = Header(...)):
    """Delete a single bullet."""
    user_id = get_user_id(authorization)

    # Verify entry ownership
    entry_result = supabase.table("entries")\
        .select("id")\
        .eq("user_id", user_id)\
        .eq("date", entry_date)\
        .execute()

    if not entry_result.data:
        raise HTTPException(status_code=404, detail="Entry not found")

    result = supabase.table("bullets")\
        .delete()\
        .eq("id", str(bullet_id))\
        .execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Bullet not found")

    return {"message": "Bullet deleted"}
