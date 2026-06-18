using TestOllamaAPI.Models;

namespace TestOllamaAPI.Services
{
    public interface IConversationService
    {
        Conversation CreateConversation(string title = null);
        Conversation GetConversation(string conversationId);
        List<Conversation> GetAllConversations();
        Task<ConversationResponse> SendMessage(string conversationId, string message, string model = "llama2");
        void DeleteConversation(string conversationId);
    }
}
