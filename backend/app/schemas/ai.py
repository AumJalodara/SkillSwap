from pydantic import BaseModel, Field

class SkillExtractionRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)

class SkillExtractionResponse(BaseModel):
    source: str
    teaching: list[str]
    learning: list[str]
