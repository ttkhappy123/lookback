from fastapi import APIRouter, HTTPException, Header, Query
from app.models.schemas import (
    RollupCreate, RollupUpdate, RollupResponse,
    RollupBulletCreate, RollupBulletResponse
)
from app.services.ai_processor import generate_rollup
from app.services.supabase import supabase
from datetime import date, timedelta
from typing import Optional


router = APIRouter(prefix="/rollups", tags=["rollups"])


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


def parse_week(week_str: str) -> tuple[date, date]:
    """Parse ISO week string (e.g., 2026-W05) to date range."""
    year, week = week_str.split("-W")
    year = int(year)
    week = int(week)

    # First day of year
    jan1 = date(year, 1, 1)
    # Days to first Monday
    days_to_monday = (7 - jan1.weekday()) % 7
    first_monday = jan1 + timedelta(days=days_to_monday)

    # Start of requested week
    week_start = first_monday + timedelta(weeks=week - 1)
    week_end = week_start + timedelta(days=7)

    return week_start, week_end


def parse_month(month_str: str) -> tuple[date, date]:
    """Parse month string (e.g., 2026-02) to date range."""
    year, month = map(int, month_str.split("-"))
    start_date = date(year, month, 1)
    if month == 12:
        end_date = date(year + 1, 1, 1)
    else:
        end_date = date(year, month + 1, 1)
    return start_date, end_date


async def get_bullets_for_period(user_id: str, start_date: date, end_date: date) -> dict[str, list[str]]:
    """Fetch all bullets for entries in a date range, grouped by type."""
    # Get entries in range
    entries_result = supabase.table("entries")\
        .select("id")\
        .eq("user_id", user_id)\
        .gte("date", start_date.isoformat())\
        .lt("date", end_date.isoformat())\
        .execute()

    if not entries_result.data:
        return {"walkthrough": [], "todo": [], "shoutout": []}

    entry_ids = [e["id"] for e in entries_result.data]

    # Get all bullets for these entries
    bullets_result = supabase.table("bullets")\
        .select("type, content")\
        .in_("entry_id", entry_ids)\
        .execute()

    # Group by type
    bullets_by_type = {"walkthrough": [], "todo": [], "shoutout": []}
    for b in (bullets_result.data or []):
        if b["type"] in bullets_by_type:
            bullets_by_type[b["type"]].append(b["content"])

    return bullets_by_type


@router.post("/weekly/generate")
async def generate_weekly_rollup(week: str = Query(..., description="ISO week format: 2026-W05"), authorization: str = Header(...)):
    """Generate a weekly rollup from entries (not saved)."""
    user_id = get_user_id(authorization)
    start_date, end_date = parse_week(week)

    bullets_by_type = await get_bullets_for_period(user_id, start_date, end_date)

    if not any(bullets_by_type.values()):
        raise HTTPException(status_code=404, detail="No entries found for this week")

    result = await generate_rollup(bullets_by_type, "weekly")

    # Convert to RollupBulletCreate format
    bullets = []
    for idx, content in enumerate(result.get("accomplishments", [])):
        bullets.append({"type": "accomplishment", "content": content, "position": idx})
    for idx, content in enumerate(result.get("tasks", [])):
        bullets.append({"type": "task", "content": content, "position": idx})
    for idx, content in enumerate(result.get("highlights", [])):
        bullets.append({"type": "highlight", "content": content, "position": idx})

    return {"bullets": bullets, "period_type": "weekly", "period_start": start_date.isoformat()}


@router.post("/monthly/generate")
async def generate_monthly_rollup(month: str = Query(..., description="Month format: 2026-02"), authorization: str = Header(...)):
    """Generate a monthly rollup from entries (not saved)."""
    user_id = get_user_id(authorization)
    start_date, end_date = parse_month(month)

    bullets_by_type = await get_bullets_for_period(user_id, start_date, end_date)

    if not any(bullets_by_type.values()):
        raise HTTPException(status_code=404, detail="No entries found for this month")

    result = await generate_rollup(bullets_by_type, "monthly")

    # Convert to RollupBulletCreate format
    bullets = []
    for idx, content in enumerate(result.get("accomplishments", [])):
        bullets.append({"type": "accomplishment", "content": content, "position": idx})
    for idx, content in enumerate(result.get("tasks", [])):
        bullets.append({"type": "task", "content": content, "position": idx})
    for idx, content in enumerate(result.get("highlights", [])):
        bullets.append({"type": "highlight", "content": content, "position": idx})

    return {"bullets": bullets, "period_type": "monthly", "period_start": start_date.isoformat()}


@router.get("/weekly", response_model=Optional[RollupResponse])
async def get_weekly_rollup(week: str = Query(...), authorization: str = Header(...)):
    """Get a saved weekly rollup."""
    user_id = get_user_id(authorization)
    start_date, _ = parse_week(week)

    rollup_result = supabase.table("rollups")\
        .select("*")\
        .eq("user_id", user_id)\
        .eq("period_type", "weekly")\
        .eq("period_start", start_date.isoformat())\
        .execute()

    if not rollup_result.data:
        return None

    rollup_data = rollup_result.data[0]

    # Fetch rollup bullets
    bullets_result = supabase.table("rollup_bullets")\
        .select("*")\
        .eq("rollup_id", rollup_data["id"])\
        .order("type")\
        .order("position")\
        .execute()

    return RollupResponse(
        id=rollup_data["id"],
        period_type=rollup_data["period_type"],
        period_start=rollup_data["period_start"],
        bullets=[RollupBulletResponse(**b) for b in (bullets_result.data or [])],
        created_at=rollup_data["created_at"],
        updated_at=rollup_data["updated_at"]
    )


@router.get("/monthly", response_model=Optional[RollupResponse])
async def get_monthly_rollup(month: str = Query(...), authorization: str = Header(...)):
    """Get a saved monthly rollup."""
    user_id = get_user_id(authorization)
    start_date, _ = parse_month(month)

    rollup_result = supabase.table("rollups")\
        .select("*")\
        .eq("user_id", user_id)\
        .eq("period_type", "monthly")\
        .eq("period_start", start_date.isoformat())\
        .execute()

    if not rollup_result.data:
        return None

    rollup_data = rollup_result.data[0]

    # Fetch rollup bullets
    bullets_result = supabase.table("rollup_bullets")\
        .select("*")\
        .eq("rollup_id", rollup_data["id"])\
        .order("type")\
        .order("position")\
        .execute()

    return RollupResponse(
        id=rollup_data["id"],
        period_type=rollup_data["period_type"],
        period_start=rollup_data["period_start"],
        bullets=[RollupBulletResponse(**b) for b in (bullets_result.data or [])],
        created_at=rollup_data["created_at"],
        updated_at=rollup_data["updated_at"]
    )


@router.put("/weekly/{week}", response_model=RollupResponse)
async def save_weekly_rollup(week: str, rollup: RollupCreate, authorization: str = Header(...)):
    """Save or update a weekly rollup."""
    user_id = get_user_id(authorization)
    start_date, _ = parse_week(week)

    # Check if rollup exists
    existing = supabase.table("rollups")\
        .select("id")\
        .eq("user_id", user_id)\
        .eq("period_type", "weekly")\
        .eq("period_start", start_date.isoformat())\
        .execute()

    if existing.data:
        rollup_id = existing.data[0]["id"]
        # Delete existing bullets
        supabase.table("rollup_bullets").delete().eq("rollup_id", rollup_id).execute()
        # Update timestamp
        supabase.table("rollups").update({"updated_at": "now()"}).eq("id", rollup_id).execute()
    else:
        # Create new rollup
        result = supabase.table("rollups").insert({
            "user_id": user_id,
            "period_type": "weekly",
            "period_start": start_date.isoformat()
        }).execute()
        rollup_id = result.data[0]["id"]

    # Insert bullets
    if rollup.bullets:
        bullets_data = [
            {
                "rollup_id": rollup_id,
                "type": b.type,
                "content": b.content,
                "position": b.position or idx
            }
            for idx, b in enumerate(rollup.bullets)
        ]
        supabase.table("rollup_bullets").insert(bullets_data).execute()

    return await get_weekly_rollup(week, authorization)


@router.put("/monthly/{month}", response_model=RollupResponse)
async def save_monthly_rollup(month: str, rollup: RollupCreate, authorization: str = Header(...)):
    """Save or update a monthly rollup."""
    user_id = get_user_id(authorization)
    start_date, _ = parse_month(month)

    # Check if rollup exists
    existing = supabase.table("rollups")\
        .select("id")\
        .eq("user_id", user_id)\
        .eq("period_type", "monthly")\
        .eq("period_start", start_date.isoformat())\
        .execute()

    if existing.data:
        rollup_id = existing.data[0]["id"]
        # Delete existing bullets
        supabase.table("rollup_bullets").delete().eq("rollup_id", rollup_id).execute()
        # Update timestamp
        supabase.table("rollups").update({"updated_at": "now()"}).eq("id", rollup_id).execute()
    else:
        # Create new rollup
        result = supabase.table("rollups").insert({
            "user_id": user_id,
            "period_type": "monthly",
            "period_start": start_date.isoformat()
        }).execute()
        rollup_id = result.data[0]["id"]

    # Insert bullets
    if rollup.bullets:
        bullets_data = [
            {
                "rollup_id": rollup_id,
                "type": b.type,
                "content": b.content,
                "position": b.position or idx
            }
            for idx, b in enumerate(rollup.bullets)
        ]
        supabase.table("rollup_bullets").insert(bullets_data).execute()

    return await get_monthly_rollup(month, authorization)


@router.delete("/{period_type}/{period}")
async def delete_rollup(period_type: str, period: str, authorization: str = Header(...)):
    """Delete a rollup."""
    user_id = get_user_id(authorization)

    if period_type == "weekly":
        start_date, _ = parse_week(period)
    elif period_type == "monthly":
        start_date, _ = parse_month(period)
    else:
        raise HTTPException(status_code=400, detail="Invalid period_type")

    result = supabase.table("rollups")\
        .delete()\
        .eq("user_id", user_id)\
        .eq("period_type", period_type)\
        .eq("period_start", start_date.isoformat())\
        .execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Rollup not found")

    return {"message": "Rollup deleted"}


@router.get("/export")
async def export_rollup(
    type: str = Query(..., description="weekly or monthly"),
    period: str = Query(..., description="2026-W05 or 2026-02"),
    format: str = Query("text", description="text or markdown"),
    authorization: str = Header(...)
):
    """Export a rollup as formatted text."""
    if type == "weekly":
        rollup = await get_weekly_rollup(period, authorization)
    elif type == "monthly":
        rollup = await get_monthly_rollup(period, authorization)
    else:
        raise HTTPException(status_code=400, detail="Invalid type")

    if rollup is None:
        raise HTTPException(status_code=404, detail="Rollup not found")

    # Group bullets by type
    accomplishments = [b.content for b in rollup.bullets if b.type == "accomplishment"]
    tasks = [b.content for b in rollup.bullets if b.type == "task"]
    highlights = [b.content for b in rollup.bullets if b.type == "highlight"]

    if format == "markdown":
        lines = [
            f"# {'Weekly' if type == 'weekly' else 'Monthly'} Summary - {period}",
            "",
            "## Key Accomplishments",
            *[f"- {a}" for a in accomplishments],
            "",
            "## Tasks Summary",
            *[f"- {t}" for t in tasks],
            "",
            "## Highlights",
            *[f"- {h}" for h in highlights],
        ]
    else:
        lines = [
            f"{'Weekly' if type == 'weekly' else 'Monthly'} Summary - {period}",
            "",
            "KEY ACCOMPLISHMENTS:",
            *[f"• {a}" for a in accomplishments],
            "",
            "TASKS SUMMARY:",
            *[f"• {t}" for t in tasks],
            "",
            "HIGHLIGHTS:",
            *[f"• {h}" for h in highlights],
        ]

    return {"content": "\n".join(lines)}
