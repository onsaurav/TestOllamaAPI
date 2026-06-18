namespace TestOllamaAPI.Services
{
    public interface IOllamaService
    {
        Task<string> GenerateResponse(string prompt, string model = "llama2", bool stream = false);
    }
}
