namespace TestOllamaAPI.Models
{
    public class GenerateResponse
    {
        public string Model { get; set; }
        public string Response { get; set; }
        public long CreatedAt { get; set; }
        public bool Done { get; set; }
    }
}
