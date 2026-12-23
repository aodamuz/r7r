# Versiones fijadas de GitHub Actions

> Fecha de verificación: **2026-12-22**.
> Verificado contra `https://api.github.com/repos/<owner>/<repo>/releases/latest` y
> `.../git/refs/tags/<tag>` (pelando tags anotados con `.../git/tags/<sha>`), porque el
> entorno local no dispone de `gh`. Los SHAs son verificables con:
>
> ```bash
> gh api repos/<owner>/<repo>/git/ref/tags/<tag> --jq '.object.sha'
> # si el objeto es un tag anotado, pelar con:
> gh api repos/<owner>/<repo>/git/tags/<sha> --jq '.object.sha'
> ```
>
> En los workflows se usa siempre `uses: <owner>/<repo>@<SHA> # <tag>`.

| Action | Ref / tag | SHA (commit) | Verificación |
|--------|-----------|--------------|--------------|
| `tauri-apps/tauri-action` | `action-v1.0.1` | `2bdb93444bec41549fade7826d20ae1631b599eb` | `gh api repos/tauri-apps/tauri-action/git/ref/tags/action-v1.0.1 --jq '.object.sha'` |
| `actions/checkout` | `v7.0.1` | `3d3c42e5aac5ba805825da76410c181273ba90b1` | `gh api repos/actions/checkout/git/ref/tags/v7.0.1 --jq '.object.sha'` |
| `actions/setup-node` | `v7.2.0` | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | `gh api repos/actions/setup-node/git/ref/tags/v7.2.0 --jq '.object.sha'` |
| `actions/upload-artifact` | `v7.0.2` | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | `gh api repos/actions/upload-artifact/git/ref/tags/v7.0.2 --jq '.object.sha'` |
| `pnpm/action-setup` | `v6.1.1` | `73e46992e05b19abd31f2f3c20e0e7370d762115` | `gh api repos/pnpm/action-setup/git/ref/tags/v6.1.1 --jq '.object.sha'` |
| `Swatinem/rust-cache` | `v2.9.3` | `d1527c8f67ef9af357290475d4af4b0fab8f12e0` | `gh api repos/Swatinem/rust-cache/git/ref/tags/v2.9.3 --jq '.object.sha'` |
| `taiki-e/install-action` | `v2.91.7` | `4fead11d320dd82fe0017341561c0da863a5896b` | `gh api repos/taiki-e/install-action/git/ref/tags/v2.91.7 --jq '.object.sha'` |
| `dtolnay/rust-toolchain` | rama `stable` | `e3de266d830a87de7ef0d2a8fd0427848d6e58f1` | `gh api repos/dtolnay/rust-toolchain/commits/stable --jq '.sha'` |

## Notas

- Los tags anotados (`object.type == "tag"`) se pelaron hasta el commit con
  `git/tags/<sha>` antes de registrar el SHA.
- `dtolnay/rust-toolchain` no publica releases; se fija el SHA del último commit de la
  rama `stable` y el canal se indica con `with: toolchain: stable` (más
  `components: rustfmt, clippy`).
- Revalidar y actualizar esta tabla cuando se suba una nueva versión de cualquier
  Action; nunca usar `@vN` flotante en los workflows.
