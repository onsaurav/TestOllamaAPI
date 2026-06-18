namespace TestOllamaAPI.Models
{
    public class GenerateRequest
    {
        public string Model { get; set; } = "llama2";
        public string Prompt { get; set; }
        public bool Stream { get; set; } = false;
    }
}
