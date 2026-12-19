using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using Jellyfin.Plugin.StudioHubsEnhanced.Configuration;
using Jellyfin.Plugin.StudioHubsEnhanced.Helpers;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.StudioHubsEnhanced;

/// <summary>
/// The main Studio Hubs Enhanced plugin class
/// </summary>
public class StudioHubsEnhancedPlugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    private readonly ScriptInjector _scriptInjector;
    private readonly ILoggerFactory _loggerFactory;

    public override string Name => "Studio Hubs Premiere";

    public override Guid Id => Guid.Parse("61b0880b-7b75-4ffe-9413-42b411fbbeb1");

    public override string Description => "Configurable Studio Hubs on the Home Screen with hover video previews, multi-language support, custom studios, and multiple card designs.";

    // Gets the current plugin instance.
    public static StudioHubsEnhancedPlugin? Instance { get; private set; }

    /// <summary>
    /// Initializes a new instance of the <see cref="StudioHubsEnhancedPlugin"/> class.
    /// </summary>
    /// <param name="applicationPaths">Instance of <see cref="IApplicationPaths"/>.</param>
    /// <param name="xmlSerializer">Instance of <see cref="IXmlSerializer"/>.</param>
    /// <param name="loggerFactory">Instance of <see cref="ILoggerFactory"/>.</param>
    public StudioHubsEnhancedPlugin(
        IApplicationPaths applicationPaths,
        IXmlSerializer xmlSerializer,
        ILoggerFactory loggerFactory)
        : base(applicationPaths, xmlSerializer)
    {
        Instance = this;
        _loggerFactory = loggerFactory;
        _scriptInjector = new ScriptInjector(applicationPaths, loggerFactory.CreateLogger<ScriptInjector>());

        // Ensure no duplicate studios exist from previous versions
        if (Configuration?.Studios != null)
        {
            var unique = Configuration.Studios
                .GroupBy(s => s.Id, StringComparer.OrdinalIgnoreCase)
                .Select(g => g.First())
                .ToList();
            if (unique.Count != Configuration.Studios.Count)
            {
                Configuration.Studios = unique;
                SaveConfiguration();
            }
        }

        if (Configuration != null && Configuration.IsEnabled)
        {
            _scriptInjector.Inject();
        }
        else
        {
            _scriptInjector.Remove();
        }
    }

    public override void UpdateConfiguration(BasePluginConfiguration configuration)
    {
        var oldConfig = Configuration;
        base.UpdateConfiguration(configuration);

        if (Configuration.IsEnabled && !oldConfig.IsEnabled)
        {
            _scriptInjector.Inject();
        }
        else if (!Configuration.IsEnabled && oldConfig.IsEnabled)
        {
            _scriptInjector.Remove();
        }
    }

    public IEnumerable<PluginPageInfo> GetPages()
    {
        return new[]
        {
            new PluginPageInfo
            {
                Name = Name,
                DisplayName = "Studio Hubs Premiere",
                EnableInMainMenu = true,
                MenuIcon = "movie_filter",
                EmbeddedResourcePath = string.Format(CultureInfo.InvariantCulture, "{0}.Configuration.configPage.html", GetType().Namespace)
            }
        };
    }
}
