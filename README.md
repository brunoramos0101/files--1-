# 🥷 Sistema Ninja Bruno

> **Gerenciamento PDF completo, 100% no browser, zero servidor, zero upload.**

[![GitHub Pages](https://img.shields.io/badge/Deploy-GitHub%20Pages-black?style=for-the-badge&logo=github)](https://seu-usuario.github.io/ninja-bruno)
![Version](https://img.shields.io/badge/version-4.0%20PRO-cyan?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

---

## ✨ Funcionalidades

| # | Módulo | Descrição |
| --- | --- | --- |
| 1 | 📄 **Extrair & Renomear** | Extrai páginas com prefixo, sequência e sufixo customizáveis |
| 2 | 🖼️ **Imagens para PDF** | Combina múltiplas imagens em um PDF |
| 3 | 🔗 **Unir PDFs** | Mescla N PDFs em um único arquivo |
| 4 | ✂️ **Dividir PDF** | Divide por partes iguais, intervalos ou página a página |
| 5 | 🔀 **Intercalar PDFs** | Intercala múltiplos PDFs por grupos de páginas |
| 6 | 🗑️ **Excluir Páginas** | Remove páginas específicas, pares ou ímpares |
| 7 | 📝 **Renomear Arquivos** | Renomeia lote de PDFs com pré-visualização |
| 8 | 🚚 **Romaneios** | Gera PDF profissional de romaneio de transporte |
| 9 | 🔒 **Proteger PDF** | Processamento de proteção de arquivos |
| 10 | ✨ **Otimizar Scan** | Melhora qualidade de scans via canvas rendering |
| 11 | 🖊️ **Extrair Carimbos** | Recorta carimbos de PDFs como PNG transparente |
| 12 | 🧠 **Transcrever Scan** | Reconhece textos escaneados de PDFs e imagens via OCR, com perfis por tipo e exportação TXT/DOCX |

---

## 🚀 Deploy no GitHub Pages

### Passo a passo

```bash
# 1. Clone ou faça upload dos arquivos
git clone https://github.com/seu-usuario/ninja-bruno
cd ninja-bruno

# 2. Inicializa repo (se novo)
git init
git add .
git commit -m "🥷 Sistema Ninja Bruno v4.0"
git branch -M main

# 3. Sobe para GitHub
git remote add origin https://github.com/seu-usuario/ninja-bruno.git
git push -u origin main
```

### No GitHub

1. Vá em **Settings** → **Pages**
2. Source: **main branch** → pasta **/ (root)**
3. Clique em **Save**
4. Acesse: `https://seu-usuario.github.io/ninja-bruno`

---

## 🛠️ Estrutura do Projeto

```text
ninja-bruno/
├── index.html          # Página principal
├── css/
│   └── style.css       # Dark Mode + Neon Cyber
├── js/
│   ├── app.js          # Core: navegação, toast, helpers
│   ├── modules.js      # UI de cada módulo
│   └── pdf-tools.js    # Engine de processamento PDF
└── README.md
```

---

## 📦 Dependências (CDN, sem instalação)

| Lib | Versão | Uso |
| --- | --- | --- |
| [pdf-lib](https://pdf-lib.js.org/) | 1.17.1 | Criação/edição de PDFs |
| [PDF.js](https://mozilla.github.io/pdf.js/) | 3.11.174 | Renderização de páginas |
| [JSZip](https://staufen.js.org/) | 3.10.1 | Empacotamento ZIP |
| [FileSaver.js](https://github.com/eligrey/FileSaver.js) | 2.0.5 | Download de arquivos |
| [SheetJS](https://sheetjs.com/) | 0.18.5 | Leitura de Excel |
| [Tesseract.js](https://github.com/naptha/tesseract.js) | 5.x | OCR de PDFs escaneados e imagens |
| [docx](https://github.com/dolanmiu/docx) | 8.5.0 | Exportação da transcrição para Word |

---

## 🎨 Design

- **Dark Mode** com paleta Neon Cyber
- Fontes: **Rajdhani** (títulos) + **Exo 2** (corpo) + **Share Tech Mono** (código)
- Partículas animadas, efeitos glow, hover neon
- Totalmente responsivo

---

## ⚠️ Notas

- **100% client-side**: nenhum arquivo é enviado a servidores
- **Módulo Otimizar Scan**: processo intensivo, pode ser lento em PDFs grandes
- **Proteção por senha**: limitação do browser; para senha robusta, use ferramentas desktop

---

## 👤 Autor

**Bruno** · Sistema Ninja Bruno v4.0 PRO  
*Desenvolvido com ❤️ e muito CSS neon*
