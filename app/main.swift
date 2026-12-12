// GNCA — guscio nativo macOS: una finestra con una WKWebView che carica web/index.html dal bundle.
// Tutto il calcolo dell'NCA avviene in nca.js (la stessa regola verificata contro PyTorch).
import Cocoa
import WebKit

final class ThemeBridge: NSObject, WKScriptMessageHandler {
    weak var window: NSWindow?
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let t = m.body as? String else { return }
        NSApp.appearance = NSAppearance(named: t == "dark" ? .darkAqua : .aqua)
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    var window: NSWindow!
    let bridge = ThemeBridge()

    func applicationDidFinishLaunching(_ n: Notification) {
        let cfg = WKWebViewConfiguration()
        cfg.userContentController.add(bridge, name: "theme")
        let web = WKWebView(frame: .zero, configuration: cfg)
        web.setValue(false, forKey: "drawsBackground")

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1300, height: 880),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "GNCA"
        window.titlebarAppearsTransparent = true
        window.titleVisibility = .hidden
        window.minSize = NSSize(width: 980, height: 700)
        // stesso colore dello sfondo della pagina, in chiaro e in scuro
        window.backgroundColor = NSColor(name: nil) { a in
            a.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua
                ? NSColor(srgbRed: 0x10/255, green: 0x11/255, blue: 0x11/255, alpha: 1)
                : NSColor(srgbRed: 0xf4/255, green: 0xf4/255, blue: 0xf1/255, alpha: 1)
        }
        window.contentView = web
        window.center()
        window.setFrameAutosaveName("GNCAMain")
        bridge.window = window

        let dir = Bundle.main.resourceURL!.appendingPathComponent("web")
        web.loadFileURL(dir.appendingPathComponent("index.html"), allowingReadAccessTo: dir)
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
}

// Menu minimo: Esci, Chiudi, Schermo intero
let app = NSApplication.shared
let menu = NSMenu()
let appItem = NSMenuItem(); menu.addItem(appItem)
let appMenu = NSMenu()
appMenu.addItem(withTitle: "Nascondi GNCA", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
appMenu.addItem(.separator())
appMenu.addItem(withTitle: "Esci da GNCA", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
appItem.submenu = appMenu
let winItem = NSMenuItem(); menu.addItem(winItem)
let winMenu = NSMenu(title: "Finestra")
winMenu.addItem(withTitle: "Chiudi", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
winMenu.addItem(withTitle: "Riduci a icona", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
let fs = winMenu.addItem(withTitle: "Schermo intero", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
fs.keyEquivalentModifierMask = [.command, .control]
winItem.submenu = winMenu
app.mainMenu = menu

let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
