# 📚 Bookmark Manager Pro

A powerful Chrome extension for advanced bookmark management with Windows-style interface, folder organization, and URL validation.

![Extension Icon](ukg.png)

## ✨ Features

### 🗂️ **Advanced Bookmark Management**
- **Add, Edit, Delete** bookmarks with ease
- **Folder organization** with drag & drop support
- **Cut, Copy, Paste** operations for bulk management
- **Duplicate** bookmarks and folders
- **Inline editing** with Windows-style interface

### 🔍 **Smart URL Validation**
- **Broken link detection** with comprehensive error pattern matching
- **Batch validation** for all bookmarks or specific folders
- **Progress tracking** with real-time updates
- **Error page detection** including Google Drive deleted files
- **One-click fix** with "Open URL" option for verification

### 🎨 **Modern Interface**
- **Dark/Light themes** with system theme detection
- **Responsive design** that works on all screen sizes
- **Windows-style** context menus and dialogs
- **Drag & drop** support for folders and bookmarks
- **Visual feedback** for cut operations (grayed out items)

### 📁 **Folder Management**
- **Create folders** anywhere with right-click context menu
- **Rename folders** inline (sidebar, main content, header)
- **Move folders** with drag & drop
- **Recursive operations** - copy/cut folders with all contents
- **Smart organization** with nested folder support

### 🔧 **Advanced Features**
- **Export/Import** bookmarks in JSON and HTML formats
- **Search functionality** with real-time filtering
- **Bulk operations** for efficient management
- **Auto-refresh** after all operations
- **Properties dialog** with detailed information
- **Keyboard shortcuts** for power users

## 🚀 Installation

### **From Chrome Web Store**
*Coming soon...*

### **From GitHub Releases**
1. **Go to** [Releases](https://github.com/yourusername/bookmark-manager-pro/releases)
2. **Download** the latest `bookmark-manager-pro.crx` file
3. **Open Chrome** and go to `chrome://extensions/`
4. **Enable Developer mode** (toggle in top-right)
5. **Drag and drop** the `.crx` file into Chrome
6. **Click "Add extension"** when prompted

### **Developer Installation**
1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/bookmark-manager-pro.git
   ```
2. **Open Chrome** and go to `chrome://extensions/`
3. **Enable Developer mode** (toggle in top-right)
4. **Click "Load unpacked"**
5. **Select** the cloned folder
6. **Extension loads** and is ready to use

## 📖 Usage

### **Basic Operations**
- **Click** on bookmarks to open URLs
- **Double-click** on bookmarks to edit
- **Right-click** for context menu with all options
- **Drag & drop** to move items between folders
- **Ctrl/Cmd + click** for multi-select

### **Folder Management**
- **Right-click** on folders to create subfolders
- **Double-click** on folders to rename
- **Drag folders** to reorganize structure
- **Cut/Copy/Paste** for bulk folder operations

### **URL Validation**
- **Click "Check URLs"** button in toolbar
- **Choose scope**: All URLs or specific folder
- **Monitor progress** in real-time
- **Review results** and fix broken links
- **Export broken URLs** for external processing

## 🛠️ Development

### **Prerequisites**
- **Chrome browser** (latest version)
- **Basic knowledge** of HTML, CSS, JavaScript
- **Chrome extension** development understanding

### **Project Structure**
```
bookmark-manager-pro/
├── manifest.json          # Extension configuration
├── index.html             # Main popup interface
├── index.js               # Core functionality
├── styles.css             # Styling and themes
├── dashboard.html         # Dashboard page
├── dashboard.js           # Dashboard functionality
├── background.js          # Background service worker
├── ukg.png                # Extension icon
├── README.md              # This file
└── package_extension.bat   # Packaging script
```

### **Building**
1. **Run packaging script**:
   ```bash
   package_extension.bat
   ```
2. **Or manually**:
   - Load unpacked in Chrome developer mode
   - Use "Pack extension" to create .crx file

### **Contributing**
1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

## 🔧 Configuration

### **Permissions**
- **bookmarks**: Read and modify bookmarks
- **storage**: Save user preferences and settings
- **tabs**: Open URLs in new tabs
- **host_permissions**: Access all URLs for validation

### **Settings**
- **Theme**: Auto-detect system theme or manual selection
- **View mode**: Grid or list view
- **Validation**: Configure error patterns and timeout settings
- **Export**: Choose JSON or HTML format

## 🐛 Troubleshooting

### **Common Issues**
- **Extension not loading**: Check manifest.json syntax
- **Bookmarks not saving**: Verify permissions in Chrome
- **URL validation failing**: Check internet connection and CORS policies
- **Theme not switching**: Clear browser cache and reload

### **Support**
- **Issues**: [GitHub Issues](https://github.com/yourusername/bookmark-manager-pro/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/bookmark-manager-pro/discussions)
- **Email**: your-email@example.com

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Chrome Extensions API** for bookmark management
- **Font Awesome** for icons
- **Community contributors** for feedback and suggestions

## 📊 Statistics

- **Version**: 1.0.0
- **Chrome API**: Manifest V3
- **File Size**: ~500KB
- **Languages**: HTML, CSS, JavaScript
- **Dependencies**: None (vanilla JavaScript)

---

**Made with ❤️ for better bookmark management**
