using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.Loader;
using Jellyfin.Plugin.StudioHubsEnhanced.Helpers;
using Jellyfin.Plugin.StudioHubsEnhanced.Model;
using MediaBrowser.Common.Configuration;
using Microsoft.Extensions.Logging;
using Newtonsoft.Json.Linq;

namespace Jellyfin.Plugin.StudioHubsEnhanced;

/// <summary>
/// Handles the injection of the StudioHubsEnhanced script and CSS into the Jellyfin web interface.
/// </summary>
public class ScriptInjector
{
    private readonly IApplicationPaths _appPaths;
    private readonly ILogger<ScriptInjector> _logger;

    // HTML script tag injected before &lt;/body&gt;.
    public const string ScriptTag = "<script src=\"../StudioHubsEnhanced/Resources/StudioHubsEnhanced.js\" defer></script>";

    // HTML stylesheet link tag injected before head
    public const string CssTag = "<link rel=\"stylesheet\" href=\"../StudioHubsEnhanced/Resources/StudioHubsEnhanced.css\" />";

    // Target marker in index.html where the script tag is inserted.
    public const string ScriptMarker = "</body>";

    // Target marker in index.html where the stylesheet tag is inserted.
    public const string CssMarker = "</head>";

    /// <summary>
    /// Initializes a new instance of the <see cref="ScriptInjector"/> class.
    /// </summary>
    /// <param name="appPaths">Instance of <see cref="IApplicationPaths"/>.</param>
    /// <param name="logger">The logger instance.</param>
    public ScriptInjector(IApplicationPaths appPaths, ILogger<ScriptInjector> logger)
    {
        _appPaths = appPaths;
        _logger = logger;
    }

    /// <summary>
    /// Injects the StudioHubsEnhanced script and CSS into index.html, falling back to FileTransformation if needed.
    /// </summary>
    public void Inject()
    {
        try
        {
            var webPath = GetWebPath();
            if (string.IsNullOrEmpty(webPath))
            {
                _logger.LogWarning("[StudioHubsEnhanced] Could not find Jellyfin web path. Script injection skipped. Attempting fallback.");
                RegisterFileTransformation();
                return;
            }

            var indexPath = Path.Combine(webPath, "index.html");
            if (!File.Exists(indexPath))
            {
                _logger.LogWarning("[StudioHubsEnhanced] index.html not found at {Path}. Script injection skipped. Attempting fallback.", indexPath);
                RegisterFileTransformation();
                return;
            }

            var content = File.ReadAllText(indexPath);
            var injectedJS = false;
            var injectedCSS = false;

            if (!content.Contains(ScriptTag, StringComparison.OrdinalIgnoreCase))
            {
                var index = content.IndexOf(ScriptMarker, StringComparison.OrdinalIgnoreCase);
                if (index != -1)
                {
                    content = content.Insert(index, ScriptTag + Environment.NewLine);
                    injectedJS = true;
                }
            }

            if (!content.Contains(CssTag, StringComparison.OrdinalIgnoreCase))
            {
                var index = content.IndexOf(CssMarker, StringComparison.OrdinalIgnoreCase);
                if (index != -1)
                {
                    content = content.Insert(index, CssTag + Environment.NewLine);
                    injectedCSS = true;
                }
            }

            if (injectedJS || injectedCSS)
            {
                File.WriteAllText(indexPath, content);
                _logger.LogInformation("[StudioHubsEnhanced] Injected resources into index.html.");
            }
            else
            {
                _logger.LogInformation("[StudioHubsEnhanced] Script and CSS already present in index.html.");
            }
        }
        catch (UnauthorizedAccessException)
        {
            _logger.LogWarning("[StudioHubsEnhanced] Unauthorized access when attempting to inject script into index.html. Attempting fallback.");
            RegisterFileTransformation();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "[StudioHubsEnhanced] Error injecting resources. Attempting fallback.");
            RegisterFileTransformation();
        }
    }

    /// <summary>
    /// Removes the injected script and CSS tags from index.html and unregisters any FileTransformation patches.
    /// </summary>
    public void Remove()
    {
        UnregisterFileTransformation();

        try
        {
            var webPath = GetWebPath();
            if (string.IsNullOrEmpty(webPath))
            {
                return;
            }

            var indexPath = Path.Combine(webPath, "index.html");
            if (!File.Exists(indexPath))
            {
                return;
            }

            var content = File.ReadAllText(indexPath);
            var modified = false;

            if (content.Contains(ScriptTag, StringComparison.OrdinalIgnoreCase))
            {
                content = content.Replace(ScriptTag + Environment.NewLine, "", StringComparison.OrdinalIgnoreCase)
                                 .Replace(ScriptTag, "", StringComparison.OrdinalIgnoreCase);
                modified = true;
            }

            if (content.Contains(CssTag, StringComparison.OrdinalIgnoreCase))
            {
                content = content.Replace(CssTag + Environment.NewLine, "", StringComparison.OrdinalIgnoreCase)
                                 .Replace(CssTag, "", StringComparison.OrdinalIgnoreCase);
                modified = true;
            }

            if (modified)
            {
                File.WriteAllText(indexPath, content);
                _logger.LogInformation("[StudioHubsEnhanced] Resources removed from index.html.");
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "[StudioHubsEnhanced] Error removing resources from index.html.");
        }
    }

    private string? GetWebPath()
    {
        try
        {
            var prop = _appPaths.GetType().GetProperty("WebPath", BindingFlags.Instance | BindingFlags.Public);
            var path = prop?.GetValue(_appPaths) as string;
            if (!string.IsNullOrWhiteSpace(path) && Directory.Exists(path))
            {
                return path;
            }
        }
        catch
        {
            // Ignore
        }

        var candidate = Path.Combine(AppContext.BaseDirectory, "jellyfin-web");
        if (Directory.Exists(candidate)) return candidate;

        candidate = Path.Combine(AppContext.BaseDirectory, "web");
        if (Directory.Exists(candidate)) return candidate;

        return null;
    }

    private void RegisterFileTransformation()
    {
        _logger.LogInformation("[StudioHubsEnhanced] Attempting to register file transformations.");
        try
        {
            var payloads = new List<JObject>();

            var payload = new JObject
            {
                ["id"] = "61b0880b-7b75-4ffe-9413-42b411fbbeb1",
                ["fileNamePattern"] = "index.html",
                ["callbackAssembly"] = GetType().Assembly.FullName,
                ["callbackClass"] = typeof(TransformationPatches).FullName,
                ["callbackMethod"] = nameof(TransformationPatches.IndexHtml)
            };
            payloads.Add(payload);

            var fileTransformationAssembly = AssemblyLoadContext.All
                .SelectMany(x => x.Assemblies)
                .FirstOrDefault(x => x.FullName?.Contains(".FileTransformation") ?? false);

            if (fileTransformationAssembly != null)
            {
                var pluginInterfaceType = fileTransformationAssembly.GetType("Jellyfin.Plugin.FileTransformation.PluginInterface");
                if (pluginInterfaceType != null)
                {
                    foreach (var p in payloads)
                    {
                        pluginInterfaceType.GetMethod("RegisterTransformation")?.Invoke(null, new object?[] { p });
                    }
                    _logger.LogInformation("[StudioHubsEnhanced] File transformations registered successfully.");
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[StudioHubsEnhanced] FileTransformation fallback registration failed.");
        }
    }

    private void UnregisterFileTransformation()
    {
        try
        {
            var fileTransformationAssembly = AssemblyLoadContext.All
                .SelectMany(x => x.Assemblies)
                .FirstOrDefault(x => x.FullName?.Contains(".FileTransformation") ?? false);

            if (fileTransformationAssembly != null)
            {
                var pluginInterfaceType = fileTransformationAssembly.GetType("Jellyfin.Plugin.FileTransformation.PluginInterface");
                if (pluginInterfaceType != null)
                {
                    var id = Guid.Parse("61b0880b-7b75-4ffe-9413-42b411fbbeb1");
                    pluginInterfaceType.GetMethod("RemoveTransformation")?.Invoke(null, new object?[] { id });
                    _logger.LogInformation("[StudioHubsEnhanced] File transformation unregistered successfully.");
                }
            }
        }
        catch
        {
            // Ignore
        }
    }
}
