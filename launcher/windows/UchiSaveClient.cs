using System.IO;
using System.Net.Http;
using System.Net.Http.Headers;

namespace UchiGame.Windows;

/// <summary>Opt-in ZIP save client. Call methods from background tasks.</summary>
public sealed class UchiSaveClient
{
    private readonly HttpClient _http;
    private readonly string _baseUrl;
    private readonly string _firebaseIdToken;

    public UchiSaveClient(string baseUrl, string firebaseIdToken, HttpClient? httpClient = null)
    {
        _baseUrl = baseUrl.TrimEnd('/');
        _firebaseIdToken = firebaseIdToken;
        _http = httpClient ?? new HttpClient();
    }

    private HttpRequestMessage Request(HttpMethod method, string path, bool consent = false)
    {
        var request = new HttpRequestMessage(method, _baseUrl + path);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _firebaseIdToken);
        if (consent) request.Headers.Add("X-Uchi-Save-Consent", "true");
        return request;
    }

    public async Task UploadAsync(string gameId, string slot, string zipPath, bool playerConsent, CancellationToken cancellationToken = default)
    {
        if (!playerConsent) throw new InvalidOperationException("Player consent is required.");
        await using var stream = File.OpenRead(zipPath);
        using var request = Request(HttpMethod.Put, $"/v1/saves/{Uri.EscapeDataString(gameId)}/{Uri.EscapeDataString(slot)}", true);
        using var form = new MultipartFormDataContent();
        using var content = new StreamContent(stream);
        content.Headers.ContentType = new MediaTypeHeaderValue("application/zip");
        form.Add(content, "save", slot + ".zip");
        request.Content = form;
        using var response = await _http.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();
    }

    public async Task<string> ListAsync(string gameId, CancellationToken cancellationToken = default)
    {
        using var request = Request(HttpMethod.Get, $"/v1/saves/{Uri.EscapeDataString(gameId)}");
        using var response = await _http.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadAsStringAsync(cancellationToken);
    }

    public async Task DownloadAsync(string gameId, string slot, string destinationZip, bool playerConsent, CancellationToken cancellationToken = default)
    {
        if (!playerConsent) throw new InvalidOperationException("Player consent is required.");
        using var request = Request(HttpMethod.Get, $"/v1/saves/{Uri.EscapeDataString(gameId)}/{Uri.EscapeDataString(slot)}", true);
        using var response = await _http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
        response.EnsureSuccessStatusCode();
        await using var input = await response.Content.ReadAsStreamAsync(cancellationToken);
        await using var output = File.Create(destinationZip);
        await input.CopyToAsync(output, cancellationToken);
    }

    public async Task DeleteAsync(string gameId, string slot, bool playerConsent, CancellationToken cancellationToken = default)
    {
        if (!playerConsent) throw new InvalidOperationException("Player consent is required.");
        using var request = Request(HttpMethod.Delete, $"/v1/saves/{Uri.EscapeDataString(gameId)}/{Uri.EscapeDataString(slot)}", true);
        using var response = await _http.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();
    }
}
