using TestOllamaAPI.Models;

namespace TestOllamaAPI.Services
{
    public class ConversationService : IConversationService
    {
        private readonly IOllamaService _ollamaService;
        private readonly Dictionary<string, Conversation> _conversations = new();

        public ConversationService(IOllamaService ollamaService)
        {
            _ollamaService = ollamaService;
        }

        public Conversation CreateConversation(string title = null)
        {
            var conversation = new Conversation
            {
                Title = title ?? $"Conversation {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss}"
            };
            _conversations[conversation.Id] = conversation;
            return conversation;
        }

        public Conversation GetConversation(string conversationId)
        {
            if (_conversations.TryGetValue(conversationId, out var conversation))
                return conversation;
            throw new Exception($"Conversation {conversationId} not found");
        }

        public List<Conversation> GetAllConversations()
        {
            return _conversations.Values.OrderByDescending(c => c.UpdatedAt).ToList();
        }

        public async Task<ConversationResponse> SendMessage(string conversationId, string message, string model = "llama2")
        {
            var conversation = GetConversation(conversationId);

            // Add user message
            conversation.Messages.Add(new Message
            {
                Role = "user",
                Content = message
            });

            // Build context from conversation history
            var context = BuildContext(conversation.Messages);

            // Get response from Ollama with context
            var response = await _ollamaService.GenerateResponse(context, model);

            // Add assistant response
            conversation.Messages.Add(new Message
            {
                Role = "assistant",
                Content = response
            });

            conversation.UpdatedAt = DateTime.UtcNow;

            return new ConversationResponse
            {
                Id = conversation.Id,
                Title = conversation.Title,
                Messages = conversation.Messages,
                LastResponse = response
            };
        }

        public void DeleteConversation(string conversationId)
        {
            _conversations.Remove(conversationId);
        }

        private string BuildContext(List<Message> messages)
        {
            var context = "Conversation history:\n\n";

            foreach (var msg in messages)
            {
                context += $"{msg.Role.ToUpper()}: {msg.Content}\n";
            }

            context += "\nASSISTANT:";
            return context;
        }
    }
}
