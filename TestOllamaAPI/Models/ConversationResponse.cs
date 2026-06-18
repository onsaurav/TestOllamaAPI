namespace TestOllamaAPI.Models
{
    public class ConversationResponse
    {
        public string Id { get; set; }
        public string Title { get; set; }
        public List<Message> Messages { get; set; }
        public string LastResponse { get; set; }
    }
}
