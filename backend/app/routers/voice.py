from fastapi import APIRouter, UploadFile, File, HTTPException
from app.models.schemas import TranscribeResponse
from app.services.whisper import transcribe_audio


router = APIRouter(prefix="/voice", tags=["voice"])


@router.post("/transcribe", response_model=TranscribeResponse)
async def transcribe(file: UploadFile = File(...)):
    """Transcribe an audio file using OpenAI Whisper."""
    # Validate file type
    allowed_types = ["audio/webm", "audio/mp3", "audio/wav", "audio/m4a", "audio/mpeg", "audio/mp4"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type: {file.content_type}. Allowed: {allowed_types}"
        )

    audio_bytes = await file.read()
    transcript = await transcribe_audio(audio_bytes, file.filename)

    return TranscribeResponse(transcript=transcript)
