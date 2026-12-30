using System.Diagnostics;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;

namespace UchiGame.Windows;

public sealed record UchiIdentity(string IdToken, string RefreshToken, string Email, string LocalId);

public sealed class UchiIdClient
{
    public const string ApiBaseUrl = "https://uchi-game-cloud.onrender.com";
    private const string FirebaseApiKey = "AIzaSyD3Er2iVYH6G5vj3YdF6Cj34EJXIXyEiiU";
    private const string ChatlyIdUrl = "https://dimonix-developer.github.io/chatly-id/";
    private readonly HttpClient _http = new() { Timeout = TimeSpan.FromSeconds(20) };

    public async Task<UchiIdentity> SignInAsync(CancellationToken cancellationToken = default)
    {
        using var start = await _http.PostAsync(ApiBaseUrl + "/v1/device/start", null, cancellationToken);
        start.EnsureSuccessStatusCode();
        using var startJson = JsonDocument.Parse(await start.Content.ReadAsStringAsync(cancellationToken));
        var root = startJson.RootElement;
        var sessionId = root.GetProperty("sessionId").GetString()!;
        var deviceSecret = root.GetProperty("deviceSecret").GetString()!;
        var userCode = root.GetProperty("userCode").GetString()!;
        var verifyUrl = ChatlyIdUrl + "?uchiDeviceCode=" + Uri.EscapeDataString(userCode);

        Process.Start(new ProcessStartInfo { FileName = verifyUrl, UseShellExecute = true });

        string customToken = "";
        for (var attempt = 0; attempt < 100; attempt++)
        {
            cancellationToken.ThrowIfCancellationRequested();
            await Task.Delay(TimeSpan.FromSeconds(3), cancellationToken);
            using var poll = await _http.PostAsJsonAsync(ApiBaseUrl + "/v1/device/poll",
                new { sessionId, deviceSecret }, cancellationToken);
            if (poll.StatusCode == System.Net.HttpStatusCode.Accepted) continue;
            if (poll.StatusCode == System.Net.HttpStatusCode.Gone)
                throw new InvalidOperationException("Код входа истёк. Попробуй ещё раз.");
            poll.EnsureSuccessStatusCode();
            using var pollJson = JsonDocument.Parse(await poll.Content.ReadAsStringAsync(cancellationToken));
            customToken = pollJson.RootElement.GetProperty("customToken").GetString()!;
            break;
        }

        if (string.IsNullOrWhiteSpace(customToken))
            throw new TimeoutException("Время ожидания входа истекло.");

        using var exchange = await _http.PostAsJsonAsync(
            $"https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key={FirebaseApiKey}",
            new { token = customToken, returnSecureToken = true }, cancellationToken);
        using var exchangeJson = JsonDocument.Parse(await exchange.Content.ReadAsStringAsync(cancellationToken));
        if (!exchange.IsSuccessStatusCode)
            throw new InvalidOperationException("Firebase не принял Uchi ID token: " +
                exchangeJson.RootElement.ToString());

        var data = exchangeJson.RootElement;
        return new UchiIdentity(
            data.GetProperty("idToken").GetString()!,
            data.GetProperty("refreshToken").GetString()!,
            data.TryGetProperty("email", out var email) ? email.GetString() ?? "" : "",
            data.GetProperty("localId").GetString()!
        );
    }
}
