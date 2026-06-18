using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TestOllamaAPI.Models;
using TestOllamaAPI.Services;

namespace TestOllamaAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ConversationController : ControllerBase
    {
        private readonly IConversationService _conversationService;

        public ConversationController(IConversationService conversationService)
        {
            _conversationService = conversationService;
        }

        /// <summary>
        /// Start a new conversation
        /// </summary>
        [HttpPost("start")]
        public ActionResult<ApiResponse<Conversation>> StartConversation([FromBody] dynamic request = null)
        {
            try
            {
                string title = request?.title ?? null;
                var conversation = _conversationService.CreateConversation(title);

                return Ok(new ApiResponse<Conversation>
                {
                    Success = true,
                    Data = conversation,
                    Message = "Conversation started successfully"
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<Conversation>
                {
                    Success = false,
                    Message = $"Error: {ex.Message}"
                });
            }
        }

        /// <summary>
        /// Send a message in a conversation (with context)
        /// </summary>
        [HttpPost("{conversationId}/message")]
        public async Task<ActionResult<ApiResponse<ConversationResponse>>> SendMessage(
            string conversationId,
            [FromBody] ChatRequest request)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(request?.Message))
                    return BadRequest(new ApiResponse<ConversationResponse>
                    {
                        Success = false,
                        Message = "Message is required"
                    });

                var response = await _conversationService.SendMessage(
                    conversationId,
                    request.Message,
                    request.Model
                );

                return Ok(new ApiResponse<ConversationResponse>
                {
                    Success = true,
                    Data = response,
                    Message = "Message processed successfully"
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<ConversationResponse>
                {
                    Success = false,
                    Message = $"Error: {ex.Message}"
                });
            }
        }

        /// <summary>
        /// Get conversation with all messages
        /// </summary>
        [HttpGet("{conversationId}")]
        public ActionResult<ApiResponse<Conversation>> GetConversation(string conversationId)
        {
            try
            {
                var conversation = _conversationService.GetConversation(conversationId);
                return Ok(new ApiResponse<Conversation>
                {
                    Success = true,
                    Data = conversation,
                    Message = "Conversation retrieved successfully"
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<Conversation>
                {
                    Success = false,
                    Message = $"Error: {ex.Message}"
                });
            }
        }

        /// <summary>
        /// Get all conversations
        /// </summary>
        [HttpGet]
        public ActionResult<ApiResponse<dynamic>> GetAllConversations()
        {
            try
            {
                var conversations = _conversationService.GetAllConversations();
                return Ok(new ApiResponse<dynamic>
                {
                    Success = true,
                    Data = conversations,
                    Message = $"Retrieved {conversations.Count} conversations"
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<dynamic>
                {
                    Success = false,
                    Message = $"Error: {ex.Message}"
                });
            }
        }

        /// <summary>
        /// Delete a conversation
        /// </summary>
        [HttpDelete("{conversationId}")]
        public ActionResult<ApiResponse<string>> DeleteConversation(string conversationId)
        {
            try
            {
                _conversationService.DeleteConversation(conversationId);
                return Ok(new ApiResponse<string>
                {
                    Success = true,
                    Message = "Conversation deleted successfully"
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<string>
                {
                    Success = false,
                    Message = $"Error: {ex.Message}"
                });
            }
        }
    }
}
