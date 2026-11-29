using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Tracet.Application.Abstractions;
using Tracet.Infrastructure.Ai;
using Xunit;

namespace Tracet.Tests.AiChat;

public class GeminiModelTests
{
    private sealed class CapturingGemini : HttpMessageHandler
    {
        public JsonDocument? Body { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Body = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("""{"candidates":[{"content":{"parts":[{"text":"Hi!"}]}}]}""", Encoding.UTF8, "application/json")
            };
        }
    }

    [Fact]
    public async Task Instructions_are_sent_as_the_system_instruction_and_not_as_a_user_message()
    {
        var gemini = new CapturingGemini();
        var model = new GeminiModel(
            new HttpClient(gemini) { BaseAddress = new Uri(GeminiModel.BaseAddress) },
            new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["GeminiApiKey"] = "test" }).Build());

        var reply = await model.GenerateAsync(new AiPrompt("RULES AND DATA", [new AiTurn(true, "Hello"), new AiTurn(false, "Hey"), new AiTurn(true, "Coffee?")]));

        var body = gemini.Body!.RootElement;
        Assert.Equal("Hi!", reply);
        Assert.Equal("RULES AND DATA", body.GetProperty("systemInstruction").GetProperty("parts")[0].GetProperty("text").GetString());
        var contents = body.GetProperty("contents").EnumerateArray().ToList();
        Assert.Equal(new[] { "user", "model", "user" }, contents.Select(c => c.GetProperty("role").GetString()));
        Assert.DoesNotContain(contents, c => c.GetProperty("parts")[0].GetProperty("text").GetString() == "RULES AND DATA");
    }

    [Fact]
    public async Task A_conversation_starting_with_an_old_ai_reply_is_sent_from_the_first_user_message()
    {
        var gemini = new CapturingGemini();
        var model = new GeminiModel(
            new HttpClient(gemini) { BaseAddress = new Uri(GeminiModel.BaseAddress) },
            new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["GeminiApiKey"] = "test" }).Build());

        await model.GenerateAsync(new AiPrompt("RULES", [new AiTurn(false, "old reply"), new AiTurn(true, "Coffee?")]));

        var contents = gemini.Body!.RootElement.GetProperty("contents").EnumerateArray().ToList();
        Assert.Equal("user", contents[0].GetProperty("role").GetString());
        Assert.Single(contents);
    }
}
