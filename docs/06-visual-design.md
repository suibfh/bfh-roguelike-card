# Visual Design Update v23

## Asset fallback icon

When an asset image is unavailable, the UI displays a Lucide fallback icon instead of a broken image.

For unsupported Artifact spheres, the fallback icon is `ChessQueen`.

The fallback icon color is controlled by CSS variables:

```css
--asset-fallback-color
```

Dark asset cards set this to a white tone so the icon remains visible against the card background.

## Broken image handling

`AssetImage` now switches to the fallback icon when the image request fails via `onError`.
