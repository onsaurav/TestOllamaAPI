namespace TestOllamaAPI.Models
{
    public class ChatRequest
    {
        public string ConversationId { get; set; }
        public string Model { get; set; } = "llama2";
        public string Message { get; set; }
    }
}
