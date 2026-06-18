using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TestOllamaAPI.Models;
using TestOllamaAPI.Services;

namespace TestOllamaAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ChatController : ControllerBase
    {
        private readonly IOllamaService _ollamaService;

        public ChatController(IOllamaService ollamaService)
        {
            _ollamaService = ollamaService;
        }

        /// <summary>
        /// Generate text from a prompt
        /// </summary>
        [HttpPost("generate")]
        public async Task<ActionResult<ApiResponse<string>>> Generate([FromBody] GenerateRequest request)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(request?.Prompt))
                    return BadRequest(new ApiResponse<string>
                    {
                        Success = false,
                        Message = "Prompt is required"
                    });

                var response = await _ollamaService.GenerateResponse(request.Prompt, request.Model);

                return Ok(new ApiResponse<string>
                {
                    Success = true,
                    Data = response,
                    Message = "Response generated successfully"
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

        /// <summary>
        /// Simple chat endpoint
        /// </summary>
        [HttpPost("chat")]
        public async Task<ActionResult<ApiResponse<string>>> Chat([FromBody] GenerateRequest request)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(request?.Prompt))
                    return BadRequest(new ApiResponse<string>
                    {
                        Success = false,
                        Message = "Message is required"
                    });

                var response = await _ollamaService.GenerateResponse(request.Prompt, request.Model);

                return Ok(new ApiResponse<string>
                {
                    Success = true,
                    Data = response,
                    Message = "Chat response generated"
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

        /// <summary>
        /// Health check
        /// </summary>
        [HttpGet("health")]
        public ActionResult<ApiResponse<string>> Health()
        {
            return Ok(new ApiResponse<string>
            {
                Success = true,
                Data = "API is running",
                Message = "Ollama API is healthy"
            });
        }
    }
}
