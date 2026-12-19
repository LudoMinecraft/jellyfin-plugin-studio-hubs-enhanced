using System.Collections.Generic;
using Jellyfin.Plugin.StudioHubsEnhanced.Model;
using System.Linq;
using MediaBrowser.Model.Plugins;

namespace Jellyfin.Plugin.StudioHubsEnhanced.Configuration;

/// <summary>
/// Configuration settings for the Studio Hubs Enhanced plugin.
/// </summary>
public class PluginConfiguration : BasePluginConfiguration
{
    // Gets or sets a value indicating whether the Studio Hubs row is enabled on the home screen.
    public bool IsEnabled { get; set; } = true;
    // Gets or sets the visual card theme
    public string CardDesign { get; set; } = "premiere";
    // Gets or sets the card size preset
    public string CardSize { get; set; } = "standard";
    // Gets or sets the mobile card size preset ("compact", "standard", "library").
    public string MobileCardSize { get; set; } = "compact";
    // Gets or sets the custom section heading text (empty = auto-localized)
    public string SectionTitle { get; set; } = string.Empty;
    // Gets or sets a value indicating whether the section heading above the studio row is hidden.
    public bool HideSectionTitle { get; set; } = false;
    
    // Placement option:
    // "BelowContinueWatching", "AboveContinueWatching", "BelowNextUp", "AboveNextUp",
    // "BelowMyMedia", "Top", "BelowRecentlyAdded", "Bottom", "Custom"
    // Gets or sets the home screen placement strategy
    public string Placement { get; set; } = "BelowContinueWatching";
    /// Gets or sets custom keywords used for fallback section matchmary>
    public string CustomPlacementKeywords { get; set; } = string.Empty;
    /// Gets or sets the CSS selector used when <see cref="Placement"/> is set to "ustom".>
    public string CustomPlacementSelector { get; set; } = string.Empty;

    // Gets or sets a value indicating whether hover preview videos play on card hover.
    public bool HoverVideo { get; set; } = true;
    // Gets or sets a value indicating whether hover preview videos are muted.
    public bool MuteHoverVideo { get; set; } = true;
    // Gets or sets the maximum number of hover videos preloaded on initial render.
    public int InitialHoverPreloadCount { get; set; } = 5;
    // Gets or sets a value indicating whether studio cards are displayed in random order.
    public bool RandomOrder { get; set; } = false;
    // Gets or sets the action triggered when clicking a studio card ("modal", "library", "list").
    public string ClickAction { get; set; } = "modal";

    private List<StudioItem>? _studios;
    /// <summary>
    /// Gets or sets the deduplicated list of configured studio cards.
    /// </summary>
    public List<StudioItem> Studios
    {
        get
        {
            if (_studios == null)
            {
                _studios = GetDefaultStudios();
            }
            return _studios
                .GroupBy(s => s.Id, System.StringComparer.OrdinalIgnoreCase)
                .Select(g => g.First())
                .ToList();
        }
        set
        {
            _studios = value?
                .GroupBy(s => s.Id, System.StringComparer.OrdinalIgnoreCase)
                .Select(g => g.First())
                .ToList() ?? new List<StudioItem>();
        }
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="PluginConfiguration"/> class.
    /// </summary>
    public PluginConfiguration()
    {
        _studios = GetDefaultStudios();
    }

    /// <summary>
    /// Returns the built-in list of default studio hubs.
    /// </summary>
    /// <returns>A list of default <see cref="StudioItem"/> entries.</returns>
    public static List<StudioItem> GetDefaultStudios()
    {
        return new List<StudioItem>
        {
            new()
            {
                Id = "netflix",
                Name = "Netflix",
                Aliases = new() { "netflix" },
                LogoUrl = "Resources/studios/netflix.webp",
                VideoUrl = "Resources/videos/netflix.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 1
            },
            new()
            {
                Id = "disney",
                Name = "Disney+",
                Aliases = new() { "disney plus", "disney+ originals", "disney plus originals" },
                LogoUrl = "Resources/studios/disney.webp",
                VideoUrl = "Resources/videos/disney.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 2
            },
            new()
            {
                Id = "apple-tv-plus",
                Name = "Apple TV+",
                Aliases = new() { "apple tv", "apple tv plus", "apple original", "apple originals", "apple tv+ originals", "apple studios" },
                LogoUrl = "Resources/studios/apple-tv-plus.png",
                VideoUrl = "Resources/videos/apple-tv-plus.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 3
            },
            new()
            {
                Id = "dc",
                Name = "DC",
                Aliases = new() { "dc entertainment", "dc studios", "dc comics" },
                LogoUrl = "Resources/studios/dc.webp",
                VideoUrl = "Resources/videos/dc.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 4
            },
            new()
            {
                Id = "marvel-studios",
                Name = "Marvel Studios",
                Aliases = new() { "marvel", "marvel entertainment", "marvel studios llc" },
                LogoUrl = "Resources/studios/marvel-studios.webp",
                VideoUrl = "Resources/videos/marvel-studios.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 5
            },
            new()
            {
                Id = "pixar",
                Name = "Pixar",
                Aliases = new() { "pixar animation studios", "disney pixar" },
                LogoUrl = "Resources/studios/pixar.webp",
                VideoUrl = "Resources/videos/pixar.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 6
            },
            new()
            {
                Id = "walt-disney-pictures",
                Name = "Walt Disney Pictures",
                Aliases = new() { "walt disney animation studios", "walt disney studios motion pictures", "walt disney" },
                LogoUrl = "Resources/studios/walt-disney-pictures.webp",
                VideoUrl = "Resources/videos/walt-disney-pictures.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 7
            },
            new()
            {
                Id = "warner-bros-pictures",
                Name = "Warner Bros. Pictures",
                Aliases = new() { "warner bros", "warner bros.", "warner brothers", "warner animation group" },
                LogoUrl = "Resources/studios/warner-bros-pictures.webp",
                VideoUrl = "Resources/videos/warner-bros-pictures.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 8
            },
            new()
            {
                Id = "lucasfilm-ltd",
                Name = "Lucasfilm Ltd.",
                Aliases = new() { "lucasfilm", "lucasfilm ltd" },
                LogoUrl = "Resources/studios/lucasfilm-ltd.webp",
                VideoUrl = "Resources/videos/lucasfilm-ltd.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 9
            },
            new()
            {
                Id = "columbia-pictures",
                Name = "Columbia Pictures",
                Aliases = new() { "columbia", "columbia pictures industries" },
                LogoUrl = "Resources/studios/columbia-pictures.webp",
                VideoUrl = "Resources/videos/columbia-pictures.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 10
            },
            new()
            {
                Id = "paramount-pictures",
                Name = "Paramount Pictures",
                Aliases = new() { "paramount", "paramount pictures corporation" },
                LogoUrl = "Resources/studios/paramount-pictures.webp",
                VideoUrl = "Resources/videos/paramount-pictures.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 11
            },
            new()
            {
                Id = "metro-goldwyn-mayer",
                Name = "MGM Studios",
                Aliases = new() { "mgm", "metro goldwyn mayer", "metro-goldwyn-mayer", "metro-goldwyn-mayer studios", "amazon mgm studios" },
                LogoUrl = "Resources/studios/metro-goldwyn-mayer.png",
                VideoUrl = "Resources/videos/metro-goldwyn-mayer.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 12
            },
            new()
            {
                Id = "sony-pictures",
                Name = "Sony Pictures",
                Aliases = new() { "sony", "sony pictures entertainment", "sony pictures classics", "sony pictures animation", "sony pictures television" },
                LogoUrl = "Resources/studios/sony.png",
                VideoUrl = "Resources/videos/sony.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 13
            },
            new()
            {
                Id = "dreamworks-animation",
                Name = "DreamWorks Animation",
                Aliases = new() { "dreamworks", "dreamworks pictures" },
                LogoUrl = "Resources/studios/dreamworks-animation.webp",
                VideoUrl = "Resources/videos/dreamworks-animation.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 14
            },
            new()
            {
                Id = "lionsgate",
                Name = "Lionsgate",
                Aliases = new() { "lions gate", "lions gate entertainment", "lions gate entertainment corp", "lions gate films" },
                LogoUrl = "Resources/studios/lionsgate.webp",
                VideoUrl = "Resources/videos/lionsgate.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 15
            },
            new()
            {
                Id = "prime",
                Name = "Amazon Prime",
                Aliases = new() { "amazon studios", "prime video", "amazon prime video" },
                LogoUrl = "Resources/studios/prime.png",
                VideoUrl = "Resources/videos/prime.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 16
            },
            new()
            {
                Id = "universal",
                Name = "Universal",
                Aliases = new() { "universal pictures", "universal studios" },
                LogoUrl = "Resources/studios/universal.webp",
                VideoUrl = "Resources/videos/universal.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 17
            },
            new()
            {
                Id = "fox",
                Name = "Fox",
                Aliases = new() { "20th century fox", "20th century studios", "twentieth century fox", "twentieth century studios", "fox searchlight pictures", "searchlight pictures" },
                LogoUrl = "Resources/studios/fox.png",
                VideoUrl = "Resources/videos/fox.mp4",
                IsEnabled = true,
                IsDefault = true,
                Order = 18
            }
        };
    }
}
