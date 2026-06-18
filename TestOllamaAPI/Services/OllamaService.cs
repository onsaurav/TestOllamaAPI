
using System.Text;
using System.Text.Json;

namespace TestOllamaAPI.Services
{
    public class OllamaService : IOllamaService
    {
        private readonly HttpClient _httpClient;
        private const string OllamaUrl = "http://localhost:11434/api/generate";

        public OllamaService(HttpClient httpClient)
        {
            _httpClient = httpClient;
        }

        public async Task<string> GenerateResponse(string prompt, string model = "llama2", bool stream = false)
        {
            try
            {
                var request = new
                {
                    model = model,
                    prompt = prompt,
                    stream = stream
                };

                var jsonContent = new StringContent(
                    JsonSerializer.Serialize(request),
                    Encoding.UTF8,
                    "application/json"
                );

                var response = await _httpClient.PostAsync(OllamaUrl, jsonContent);
                response.EnsureSuccessStatusCode();

                var responseText = await response.Content.ReadAsStringAsync();
                var jsonDoc = JsonDocument.Parse(responseText);
                var result = jsonDoc.RootElement.GetProperty("response").GetString();

                return result;
            }
            catch (Exception ex)
            {
                throw new Exception($"Ollama error: {ex.Message}", ex);
            }
        }
    }
}
