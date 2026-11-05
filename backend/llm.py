import os
import re
import asyncio
from typing import Any, Optional, Type
from dotenv import load_dotenv
from pydantic import BaseModel
import openai

load_dotenv(override=True)

DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "openai/gpt-oss-20b")

# Semaphore limits concurrent Groq calls to avoid bursting tier limits
_rate_limit_semaphore = asyncio.Semaphore(2)

def clean_reasoning(text: str) -> str:
    if not text:
        return ""
    # Strip closed think tags
    cleaned = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL)
    # If unclosed <think> remains at the beginning, strip up to end of thought
    if "<think>" in cleaned and "</think>" not in cleaned:
        cleaned = re.sub(r"<think>.*", "", cleaned, flags=re.DOTALL)
    return cleaned.strip()

async def call_llm(
    messages: list[dict],
    response_model: Optional[Type[BaseModel]] = None,
    system_prompt: Optional[str] = None,
    model: Optional[str] = None,
    temperature: float = 0.7,
    reasoning_effort: str = "low",
    max_tokens: int = 2048,
) -> tuple[Any, int]:
    use_model = model or DEFAULT_MODEL
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise ValueError("GROQ_API_KEY is missing. Please set your GROQ_API_KEY in .env")

    client = openai.AsyncOpenAI(base_url="https://api.groq.com/openai/v1", api_key=api_key)
    chat_messages = []
    if system_prompt:
        chat_messages.append({"role": "system", "content": system_prompt})
    chat_messages.extend(messages)

    # Groq rate limit retry loop with exponential backoff
    for attempt in range(3):
        try:
            async with _rate_limit_semaphore:
                if response_model is not None:
                    try:
                        completion = await client.beta.chat.completions.parse(
                            model=use_model,
                            messages=chat_messages,
                            temperature=temperature,
                            max_tokens=max_tokens,
                            response_format=response_model
                        )
                        parsed = completion.choices[0].message.parsed
                        tokens = completion.usage.total_tokens if completion.usage else 0
                        return parsed, tokens
                    except Exception:
                        completion = await client.chat.completions.create(
                            model=use_model,
                            messages=chat_messages,
                            temperature=temperature,
                            max_tokens=max_tokens,
                            response_format={"type": "json_object"}
                        )
                        raw_content = clean_reasoning(completion.choices[0].message.content or "{}")
                        parsed = response_model.model_validate_json(raw_content)
                        tokens = completion.usage.total_tokens if completion.usage else 0
                        return parsed, tokens
                else:
                    completion = await client.chat.completions.create(
                        model=use_model,
                        messages=chat_messages,
                        temperature=temperature,
                        max_tokens=max_tokens
                    )
                    raw_content = clean_reasoning(completion.choices[0].message.content or "")
                    tokens = completion.usage.total_tokens if completion.usage else 0
                    return raw_content, tokens

        except openai.RateLimitError as e:
            retry_after = 2.0 ** attempt
            if hasattr(e, "response") and e.response and "retry-after" in e.response.headers:
                try:
                    retry_after = float(e.response.headers["retry-after"])
                except Exception:
                    pass
            if attempt == 2:
                raise RuntimeError(f"Groq 429 rate limit reached after 3 retries: {e}")
            await asyncio.sleep(retry_after)

        except openai.AuthenticationError as e:
            raise RuntimeError(f"Groq authentication failed (401). Check GROQ_API_KEY: {e}")

        except Exception as e:
            if attempt == 2:
                raise RuntimeError(f"LLM call failed after retries: {e}")
            await asyncio.sleep(1.0)

    raise RuntimeError("Unexpected LLM failure")
