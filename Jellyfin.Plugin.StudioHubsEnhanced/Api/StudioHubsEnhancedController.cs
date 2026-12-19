using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Jellyfin.Plugin.StudioHubsEnhanced.Configuration;
using MediaBrowser.Common.Configuration;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.StudioHubsEnhanced.Api;

/// <summary>
/// API controller for serving StudioHubsEnhanced configuration, embedded resources, custom assets, and upload endpoints.
/// </summary>
[ApiController]
[Route("StudioHubsEnhanced")]
[Route("Plugins/StudioHubsEnhanced")]
public class StudioHubsEnhancedController : ControllerBase
{
    private readonly IApplicationPaths _appPaths;
    private readonly string _assetsDirectory;

    private static readonly string[] AllowedLogoExtensions = { ".png", ".webp", ".svg", ".jpg", ".jpeg" };
    private static readonly string[] AllowedVideoExtensions = { ".mp4", ".webm", ".m4v", ".mov" };

    /// <summary>
    /// Initializes a new instance of the <see cref="StudioHubsEnhancedController"/> class.
    /// </summary>
    /// <param name="appPaths">Instance of <see cref="IApplicationPaths"/>.</param>
    public StudioHubsEnhancedController(IApplicationPaths appPaths)
    {
        _appPaths = appPaths;
        var basePath = !string.IsNullOrWhiteSpace(_appPaths.PluginConfigurationsPath)
            ? _appPaths.PluginConfigurationsPath
            : Path.Combine(AppContext.BaseDirectory, "config");
        _assetsDirectory = Path.Combine(basePath, "Jellyfin.Plugin.StudioHubsEnhanced", "Assets");
    }

    /// <summary>
    /// Gets the current plugin configuration with deduplicated studio entries.
    /// </summary>
    /// <returns>The current <see cref="PluginConfiguration"/>.</returns>
    [HttpGet("Config")]
    [AllowAnonymous]
    [Produces("application/json")]
    public ActionResult<PluginConfiguration> GetConfig()
    {
        Response.Headers["Cache-Control"] = "no-cache, no-store, must-revalidate";
        var config = StudioHubsEnhancedPlugin.Instance?.Configuration ?? new PluginConfiguration();
        if (config.Studios != null)
        {
            config.Studios = config.Studios
                .GroupBy(s => s.Id, StringComparer.OrdinalIgnoreCase)
                .Select(g => g.First())
                .ToList();
        }
        return config;
    }

    /// <summary>
    /// Serves embedded web resources (JS, CSS, assets) from the plugin assembly.
    /// </summary>
    /// <param name="path">Relative resource path inside Web/.</param>
    /// <returns>The embedded resource file stream.</returns>
    [HttpGet("Resources/{*path}")]
    [AllowAnonymous]
    public IActionResult GetResource(string path)
    {
        return ServeEmbeddedWebResource(path);
    }

    /// <summary>
    /// Serves embedded default studio intro videos.
    /// </summary>
    /// <param name="path">Video filename or relative path.</param>
    /// <returns>The embedded video file stream.</returns>
    [HttpGet("videos/{*path}")]
    [AllowAnonymous]
    public IActionResult GetVideo(string path)
    {
        return ServeEmbeddedWebResource("videos/" + path);
    }

    /// <summary>
    /// Serves embedded default studio logo images.
    /// </summary>
    /// <param name="path">Logo filename or relative path.</param>
    /// <returns>The embedded image file stream.</returns>
    [HttpGet("studios/{*path}")]
    [AllowAnonymous]
    public IActionResult GetStudio(string path)
    {
        return ServeEmbeddedWebResource("studios/" + path);
    }

    private IActionResult ServeEmbeddedWebResource(string path)
    {
        if (string.IsNullOrWhiteSpace(path) || path.Contains("..", StringComparison.Ordinal))
        {
            return BadRequest();
        }

        var cleanPath = path.TrimStart('/', '\\').Replace('\\', '/');
        var assembly = typeof(StudioHubsEnhancedPlugin).Assembly;
        
        // Manifest resource naming: Jellyfin.Plugin.StudioHubsEnhanced.Web.<segments...>
        // Folder separators become dots
        var resourceSegments = cleanPath.Split('/');
        var resourceName = $"Jellyfin.Plugin.StudioHubsEnhanced.Web.{string.Join(".", resourceSegments)}";

        var stream = assembly.GetManifestResourceStream(resourceName);
        if (stream == null)
        {
            return NotFound($"Resource not found: {cleanPath}");
        }

        // Pictures and videos never change within a version. Scripts and styles stay uncached, so an update shows at once.
        if (!cleanPath.EndsWith(".js", StringComparison.OrdinalIgnoreCase) && !cleanPath.EndsWith(".css", StringComparison.OrdinalIgnoreCase))
        {
            Response.Headers["Cache-Control"] = "public, max-age=86400";
        }

        var contentType = GetContentType(cleanPath);
        return File(stream, contentType, enableRangeProcessing: true);
    }

    private bool IsInsideDirectory(string path, string directory)
    {
        var root = Path.GetFullPath(directory).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
        return Path.GetFullPath(path).StartsWith(root, StringComparison.Ordinal);
    }

    /// <summary>
    /// Serves a user-uploaded custom studio logo or video from the plugin's Assets directory.
    /// </summary>
    /// <param name="path">The asset filename.</param>
    /// <returns>The physical file with range processing enabled.</returns>
    [HttpGet("Assets/{*path}")]
    [AllowAnonymous]
    public IActionResult GetAsset(string path)
    {
        if (string.IsNullOrWhiteSpace(path) || path.Contains("..", StringComparison.Ordinal))
        {
            return BadRequest();
        }

        var cleanFileName = Path.GetFileName(path);
        var fullPath = Path.Combine(_assetsDirectory, cleanFileName);

        if (!IsInsideDirectory(fullPath, _assetsDirectory) || !System.IO.File.Exists(fullPath))
        {
            return NotFound();
        }

        var contentType = GetContentType(cleanFileName);
        return PhysicalFile(fullPath, contentType, enableRangeProcessing: true);
    }

    /// <summary>
    /// Uploads a custom studio logo image (Admin only).
    /// </summary>
    /// <param name="file">The uploaded image file.</param>
    /// <param name="studioId">Optional studio ID used in the generated filename.</param>
    /// <returns>JSON object containing the relative asset URL.</returns>
    [Authorize(Policy = "RequiresElevation")]
    [HttpPost("UploadLogo")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadLogo([FromForm] IFormFile file, [FromQuery] string? studioId = null)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest("No file uploaded.");
        }

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (string.IsNullOrEmpty(ext) || !AllowedLogoExtensions.Contains(ext))
        {
            return BadRequest($"Invalid image format. Allowed formats: {string.Join(", ", AllowedLogoExtensions)}");
        }

        try
        {
            Directory.CreateDirectory(_assetsDirectory);

            var safeId = !string.IsNullOrWhiteSpace(studioId)
                ? string.Concat(studioId.Where(c => char.IsLetterOrDigit(c) || c == '-' || c == '_')).ToLowerInvariant()
                : Guid.NewGuid().ToString("N");

            var targetFileName = $"logo_{safeId}_{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}{ext}";
            var targetPath = Path.Combine(_assetsDirectory, targetFileName);
            if (!IsInsideDirectory(targetPath, _assetsDirectory))
            {
                return BadRequest("Invalid target path.");
            }

            await using (var stream = new FileStream(targetPath, FileMode.Create, FileAccess.Write, FileShare.None))
            {
                await file.CopyToAsync(stream).ConfigureAwait(false);
            }

            var relativeUrl = $"/StudioHubsEnhanced/Assets/{targetFileName}";
            return Ok(new { ok = true, url = relativeUrl, fileName = targetFileName });
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>
    /// Uploads a custom studio hover preview video (Admin only).
    /// </summary>
    /// <param name="file">The uploaded video file.</param>
    /// <param name="studioId">Optional studio ID used in the generated filename.</param>
    /// <returns>JSON object containing the relative asset URL.</returns>
    [Authorize(Policy = "RequiresElevation")]
    [HttpPost("UploadVideo")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadVideo([FromForm] IFormFile file, [FromQuery] string? studioId = null)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest("No file uploaded.");
        }

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (string.IsNullOrEmpty(ext) || !AllowedVideoExtensions.Contains(ext))
        {
            return BadRequest($"Invalid video format. Allowed formats: {string.Join(", ", AllowedVideoExtensions)}");
        }

        try
        {
            Directory.CreateDirectory(_assetsDirectory);

            var safeId = !string.IsNullOrWhiteSpace(studioId)
                ? string.Concat(studioId.Where(c => char.IsLetterOrDigit(c) || c == '-' || c == '_')).ToLowerInvariant()
                : Guid.NewGuid().ToString("N");

            var targetFileName = $"video_{safeId}_{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}{ext}";
            var targetPath = Path.Combine(_assetsDirectory, targetFileName);
            if (!IsInsideDirectory(targetPath, _assetsDirectory))
            {
                return BadRequest("Invalid target path.");
            }

            await using (var stream = new FileStream(targetPath, FileMode.Create, FileAccess.Write, FileShare.None))
            {
                await file.CopyToAsync(stream).ConfigureAwait(false);
            }

            var relativeUrl = $"/StudioHubsEnhanced/Assets/{targetFileName}";
            return Ok(new { ok = true, url = relativeUrl, fileName = targetFileName });
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>
    /// Resets the configured studios back to the built-in default list (Admin only).
    /// </summary>
    /// <returns>JSON object containing the updated configuration.</returns>
    [Authorize(Policy = "RequiresElevation")]
    [HttpPost("ResetDefaults")]
    public IActionResult ResetDefaults()
    {
        var plugin = StudioHubsEnhancedPlugin.Instance;
        if (plugin == null)
        {
            return StatusCode(500, "Plugin instance not found.");
        }

        var config = plugin.Configuration;
        config.Studios = PluginConfiguration.GetDefaultStudios();
        plugin.UpdateConfiguration(config);

        return Ok(new { ok = true, config });
    }

    private static string GetContentType(string path)
    {
        var ext = Path.GetExtension(path).ToLowerInvariant();
        return ext switch
        {
            ".js" => "application/javascript",
            ".css" => "text/css",
            ".html" => "text/html",
            ".svg" => "image/svg+xml",
            ".png" => "image/png",
            ".webp" => "image/webp",
            ".jpg" or ".jpeg" => "image/jpeg",
            ".mp4" => "video/mp4",
            ".webm" => "video/webm",
            ".m4v" => "video/x-m4v",
            ".mov" => "video/quicktime",
            ".json" => "application/json",
            _ => "application/octet-stream"
        };
    }
}
