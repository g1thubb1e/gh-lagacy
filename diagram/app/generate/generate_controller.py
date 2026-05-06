from __future__ import annotations

from fastapi import APIRouter

from app.generate.generate_service import generate_stream, get_generation_cost

router = APIRouter(prefix="/generate", tags=["AI"])
router.add_api_route("/cost", get_generation_cost, methods=["POST"])
router.add_api_route("/stream", generate_stream, methods=["POST"])
