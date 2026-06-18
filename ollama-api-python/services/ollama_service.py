import requests
from config import settings


class OllamaService:
    def __init__(self):
        self.base_url = settings.OLLAMA_BASE_URL
        self.generate_url = f"{self.base_url}/api/generate"

    async def generate_response(self, prompt: str, model: str = None) -> str:
        try:
            model = model or settings.OLLAMA_MODEL

            payload = {
                "model": model,
                "prompt": prompt,
                "stream": False
            }

            response = requests.post(
                self.generate_url,
                json=payload,
                timeout=300
            )
            response.raise_for_status()

            result = response.json()
            return result.get("response", "").strip()

        except requests.exceptions.ConnectionError:
            raise Exception("Cannot connect to Ollama. Make sure it's running on " + self.base_url)
        except Exception as e:
            raise Exception(f"Ollama error: {str(e)}")
