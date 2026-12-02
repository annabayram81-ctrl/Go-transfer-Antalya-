import SwiftUI
import WebKit

private let home = URL(string: "https://antalya-transfer.vercel.app")!

private struct SavedPage: Codable, Identifiable {
    var id: URL { url }
    let url: URL
    let title: String
}

@main
struct GoTransferApp: App {
    var body: some Scene {
        WindowGroup { TransferView() }
    }
}

private struct TransferView: View {
    @AppStorage("savedPages") private var savedData = Data()
    @State private var page: SavedPage?
    @State private var destination = home
    @State private var loadID = UUID()
    @State private var showSaved = false
    @State private var failed = false

    private var saved: [SavedPage] {
        (try? JSONDecoder().decode([SavedPage].self, from: savedData)) ?? []
    }

    var body: some View {
        NavigationStack {
            Group {
                if failed {
                    VStack(spacing: 16) {
                        Text("The page couldn’t be loaded.")
                        Button("Try Again") { open(destination) }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    TransferWebView(url: destination, page: $page, failed: $failed)
                        .id(loadID)
                }
            }
            .navigationTitle("GoTransfer")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button { open(home) } label: { Label("Home", systemImage: "house") }
                }
                ToolbarItemGroup(placement: .navigationBarTrailing) {
                    Button {
                        guard let page, !saved.contains(where: { $0.id == page.id }) else { return }
                        store(saved + [page])
                    } label: {
                        Label("Save current page", systemImage: "bookmark")
                    }
                    .disabled(page == nil || saved.contains(where: { $0.id == page?.id }))
                    Button { showSaved = true } label: {
                        Label("Saved pages", systemImage: "list.bullet")
                    }
                }
            }
            .sheet(isPresented: $showSaved) {
                NavigationStack {
                    List {
                        if saved.isEmpty {
                            Text("Save a route or page to find it here later.")
                                .foregroundStyle(.secondary)
                        }
                        ForEach(saved) { item in
                            Button(item.title) {
                                showSaved = false
                                open(item.url)
                            }
                        }
                        .onDelete { offsets in
                            var remaining = saved
                            remaining.remove(atOffsets: offsets)
                            store(remaining)
                        }
                    }
                    .navigationTitle("Saved pages")
                    .toolbar { Button("Done") { showSaved = false } }
                }
            }
        }
    }

    private func open(_ url: URL) {
        destination = url
        loadID = UUID()
        page = nil
        failed = false
    }

    private func store(_ pages: [SavedPage]) {
        if let data = try? JSONEncoder().encode(pages) { savedData = data }
    }
}

private struct TransferWebView: UIViewRepresentable {
    let url: URL
    @Binding var page: SavedPage?
    @Binding var failed: Bool

    func makeCoordinator() -> Coordinator { Coordinator(page: $page, failed: $failed) }

    func makeUIView(context: Context) -> WKWebView {
        let view = WKWebView()
        view.navigationDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = true
        view.load(URLRequest(url: url))
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate {
        @Binding var page: SavedPage?
        @Binding var failed: Bool

        init(page: Binding<SavedPage?>, failed: Binding<Bool>) {
            _page = page
            _failed = failed
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = action.request.url else {
                decisionHandler(.cancel)
                return
            }
            if url.scheme == "https", url.host == home.host {
                if action.targetFrame == nil {
                    decisionHandler(.cancel)
                    webView.load(action.request)
                } else {
                    decisionHandler(.allow)
                }
                return
            }
            decisionHandler(.cancel)
            if action.navigationType == .linkActivated,
               ["https", "http", "tel", "mailto", "whatsapp", "tg"].contains(url.scheme ?? "") {
                UIApplication.shared.open(url)
            }
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            guard let url = webView.url else { return }
            page = SavedPage(url: url, title: webView.title ?? url.absoluteString)
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            if (error as NSError).code != NSURLErrorCancelled { failed = true }
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                     withError error: Error) {
            if (error as NSError).code != NSURLErrorCancelled { failed = true }
        }
    }
}
