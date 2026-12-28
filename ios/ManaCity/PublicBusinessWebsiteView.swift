import SwiftUI
import WebKit

// MARK: - Live Storefront Popup (WKWebView + Floating Bottom Contact Dock)
struct PublicBusinessWebsiteView: View {
    let business: Business
    let onClose: () -> Void

    @Environment(\.openURL) private var openURL

    @State private var isLoadingWeb: Bool = true
    @State private var loadError: String? = nil
    @State private var reloadTrigger: Int = 0
    @State private var showQuoteSheet: Bool = false

    private var storefrontURLString: String {
        let identifier = !business.slug.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            ? business.slug.trimmingCharacters(in: .whitespacesAndNewlines)
            : business.id
        return "https://manacity.in/site/\(identifier)"
    }

    private var storefrontURL: URL? {
        URL(string: storefrontURLString)
    }

    private var cleanedPhoneDigits: String {
        let digits = business.phone.filter { $0.isNumber }
        if digits.count == 10 { return "91\(digits)" }
        return digits
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            Color.manaBackground.ignoresSafeArea()

            VStack(spacing: 0) {
                // MARK: - Top Storefront Bar
                HStack(spacing: 10) {
                    Button(action: onClose) {
                        Image(systemName: "xmark")
                            .font(.system(size: 14, weight: .bold))
                            .foregroundColor(.manaTextPrimary)
                            .frame(width: 34, height: 34)
                            .background(Color.manaBackground)
                            .clipShape(Circle())
                            .overlay(Circle().stroke(Color.manaBorder, lineWidth: 1))
                    }

                    HStack(spacing: 8) {
                        if let url = fullImageUrl(business.logoUrl) {
                            AsyncImage(url: url) { phase in
                                switch phase {
                                case .success(let img):
                                    img.resizable().aspectRatio(contentMode: .fit).padding(2)
                                default:
                                    RoundedRectangle(cornerRadius: 6).fill(Color.manaViolet.opacity(0.15))
                                }
                            }
                            .frame(width: 30, height: 30)
                            .background(Color.white)
                            .clipShape(RoundedRectangle(cornerRadius: 7))
                            .overlay(RoundedRectangle(cornerRadius: 7).stroke(Color.manaBorder, lineWidth: 1))
                        }

                        VStack(alignment: .leading, spacing: 1) {
                            HStack(spacing: 4) {
                                Text(business.name)
                                    .font(.system(size: 14, weight: .bold))
                                    .foregroundColor(.manaTextPrimary)
                                    .lineLimit(1)
                                if business.isVerified && business.isClaimed {
                                    Image(systemName: "checkmark.seal.fill")
                                        .font(.system(size: 11))
                                        .foregroundColor(.manaEmerald)
                                }
                            }
                            Text(business.category)
                                .font(.system(size: 10, weight: .semibold))
                                .foregroundColor(.manaTextSecondary)
                                .lineLimit(1)
                        }
                    }

                    Spacer(minLength: 4)

                    if let shareURL = storefrontURL {
                        ShareLink(
                            item: shareURL,
                            subject: Text(business.name),
                            message: Text("Check out \(business.name) on ManaCity")
                        ) {
                            Image(systemName: "square.and.arrow.up")
                                .font(.system(size: 14, weight: .bold))
                                .foregroundColor(.manaViolet)
                                .frame(width: 34, height: 34)
                                .background(Color.manaViolet.opacity(0.1))
                                .clipShape(Circle())
                        }
                    }

                    Button(action: {
                        loadError = nil
                        isLoadingWeb = true
                        reloadTrigger += 1
                    }) {
                        Image(systemName: "arrow.clockwise")
                            .font(.system(size: 13, weight: .bold))
                            .foregroundColor(.manaTextSecondary)
                            .frame(width: 34, height: 34)
                            .background(Color.manaBackground)
                            .clipShape(Circle())
                            .overlay(Circle().stroke(Color.manaBorder, lineWidth: 1))
                    }
                }
                .padding(.horizontal, 14)
                .padding(.vertical, 10)
                .background(Color.white)
                .overlay(Rectangle().frame(height: 1).foregroundColor(Color.manaBorder), alignment: .bottom)

                // Thin live loading indicator bar
                if isLoadingWeb {
                    ProgressView()
                        .progressViewStyle(.linear)
                        .tint(.manaViolet)
                }

                // MARK: - Embedded Real Storefront (WKWebView)
                ZStack {
                    if let url = storefrontURL {
                        StorefrontWebView(
                            url: url,
                            reloadTrigger: reloadTrigger,
                            isLoading: $isLoadingWeb,
                            loadError: $loadError
                        )
                    }

                    if let err = loadError {
                        VStack(spacing: 12) {
                            Image(systemName: "wifi.exclamationmark")
                                .font(.system(size: 38))
                                .foregroundColor(.orange)
                            Text("Couldn't load storefront")
                                .font(.system(size: 16, weight: .bold))
                                .foregroundColor(.manaTextPrimary)
                            Text(err)
                                .font(.system(size: 12))
                                .foregroundColor(.manaTextSecondary)
                                .multilineTextAlignment(.center)
                                .padding(.horizontal, 24)

                            HStack(spacing: 10) {
                                Button(action: {
                                    loadError = nil
                                    isLoadingWeb = true
                                    reloadTrigger += 1
                                }) {
                                    Text("Retry")
                                        .font(.system(size: 13, weight: .bold))
                                        .foregroundColor(.white)
                                        .padding(.horizontal, 20)
                                        .padding(.vertical, 10)
                                        .background(Color.manaViolet)
                                        .cornerRadius(10)
                                }

                                if let url = storefrontURL {
                                    Button(action: { openURL(url) }) {
                                        Text("Open in Safari ↗")
                                            .font(.system(size: 13, weight: .bold))
                                            .foregroundColor(.manaViolet)
                                            .padding(.horizontal, 16)
                                            .padding(.vertical, 10)
                                            .background(Color.manaViolet.opacity(0.12))
                                            .cornerRadius(10)
                                    }
                                }
                            }
                        }
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .background(Color.manaBackground)
                    }
                }
            }

            // MARK: - Floating Bottom Contact Bar
            floatingContactDock
        }
        .sheet(isPresented: $showQuoteSheet) {
            StorefrontQuoteSheet(business: business, onClose: { showQuoteSheet = false })
                .presentationDetents([.medium, .large])
                .preferredColorScheme(.light)
        }
        .preferredColorScheme(.light)
    }

    // MARK: - Floating Sticky Contact Dock
    private var floatingContactDock: some View {
        HStack(spacing: 8) {
            if business.isProPlan && !business.phone.isEmpty {
                // 1. Call Button
                Button(action: {
                    recordClickTelemetry(channel: "CALL")
                    let tel = business.phone.replacingOccurrences(of: " ", with: "")
                    if let url = URL(string: "tel://\(tel)") {
                        openURL(url)
                    }
                }) {
                    HStack(spacing: 5) {
                        Image(systemName: "phone.fill")
                            .font(.system(size: 13, weight: .bold))
                        Text("Call")
                            .font(.system(size: 12, weight: .bold))
                            .lineLimit(1)
                    }
                    .foregroundColor(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 11)
                    .background(Color(red: 0.08, green: 0.64, blue: 0.29))
                    .cornerRadius(12)
                }

                // 2. WhatsApp Button
                Button(action: {
                    recordClickTelemetry(channel: "WHATSAPP")
                    let msg = "Hi \(business.name), I found your business on ManaCity and would like to enquire."
                    let encoded = msg.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? ""
                    if let url = URL(string: "https://wa.me/\(cleanedPhoneDigits)?text=\(encoded)") {
                        openURL(url)
                    }
                }) {
                    HStack(spacing: 5) {
                        Image(systemName: "message.fill")
                            .font(.system(size: 13, weight: .bold))
                        Text("WhatsApp")
                            .font(.system(size: 12, weight: .bold))
                            .lineLimit(1)
                    }
                    .foregroundColor(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 11)
                    .background(Color.manaEmerald)
                    .cornerRadius(12)
                }

                // 3. Directions Button
                Button(action: openDirections) {
                    Image(systemName: "map.fill")
                        .font(.system(size: 15, weight: .bold))
                        .foregroundColor(.manaViolet)
                        .frame(width: 44, height: 40)
                        .background(Color.manaViolet.opacity(0.12))
                        .cornerRadius(12)
                }
                .accessibilityLabel("Directions")

                // 4. Get Quote Button
                Button(action: { showQuoteSheet = true }) {
                    HStack(spacing: 4) {
                        Image(systemName: "bolt.fill")
                            .font(.system(size: 12, weight: .bold))
                        Text("Quote")
                            .font(.system(size: 12, weight: .bold))
                            .lineLimit(1)
                    }
                    .foregroundColor(.white)
                    .padding(.horizontal, 13)
                    .padding(.vertical, 11)
                    .background(Color.manaViolet)
                    .cornerRadius(12)
                }
            } else if !business.isClaimed {
                // Unclaimed Business Dock: Request Quote (held) + Claim Business
                Button(action: { showQuoteSheet = true }) {
                    HStack(spacing: 5) {
                        Image(systemName: "bolt.fill")
                            .font(.system(size: 12, weight: .bold))
                        Text("Request Quote")
                            .font(.system(size: 13, weight: .bold))
                    }
                    .foregroundColor(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 11)
                    .background(Color.manaViolet)
                    .cornerRadius(12)
                }

                Button(action: {
                    let target = !business.slug.isEmpty ? business.slug : business.id
                    if let url = URL(string: "https://manacity.in/claim/\(target)") {
                        openURL(url)
                    }
                }) {
                    HStack(spacing: 5) {
                        Image(systemName: "checkmark.shield.fill")
                            .font(.system(size: 12, weight: .bold))
                        Text("Claim Profile")
                            .font(.system(size: 13, weight: .bold))
                    }
                    .foregroundColor(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 11)
                    .background(Color.orange)
                    .cornerRadius(12)
                }
            } else {
                // Non-Pro / No Phone Business Dock: Directions + Get Quote
                Button(action: openDirections) {
                    HStack(spacing: 5) {
                        Image(systemName: "map.fill")
                            .font(.system(size: 13, weight: .bold))
                        Text("Directions")
                            .font(.system(size: 13, weight: .bold))
                    }
                    .foregroundColor(.manaViolet)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 11)
                    .background(Color.manaViolet.opacity(0.12))
                    .cornerRadius(12)
                }

                Button(action: { showQuoteSheet = true }) {
                    HStack(spacing: 5) {
                        Image(systemName: "bolt.fill")
                            .font(.system(size: 12, weight: .bold))
                        Text("Send Enquiry / Quote")
                            .font(.system(size: 13, weight: .bold))
                    }
                    .foregroundColor(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 11)
                    .background(Color.manaViolet)
                    .cornerRadius(12)
                }
            }
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 10)
        .background(
            RoundedRectangle(cornerRadius: 20)
                .fill(Color.white.opacity(0.97))
                .shadow(color: Color.black.opacity(0.16), radius: 14, x: 0, y: 4)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(Color.manaBorder, lineWidth: 1)
        )
        .padding(.horizontal, 12)
        .padding(.bottom, 10)
    }

    private func openDirections() {
        let query = [business.name, business.address, business.city]
            .filter { !$0.trimmingCharacters(in: .whitespaces).isEmpty }
            .joined(separator: ", ")
        let encoded = query.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? ""
        if let url = URL(string: "https://www.google.com/maps/search/?api=1&query=\(encoded)") {
            openURL(url)
        }
    }

    private func recordClickTelemetry(channel: String) {
        guard let url = URL(string: "https://manacity.in/api/phase1/lead") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let payload: [String: Any] = [
            "businessGroupId": business.id,
            "channel": channel,
            "contactName": UserDefaults.standard.string(forKey: "userName") ?? "iOS App Visitor",
            "contactEmail": UserDefaults.standard.string(forKey: "userEmail") ?? "",
            "message": "Tapped \(channel) from ManaCity iOS Storefront"
        ]
        req.httpBody = try? JSONSerialization.data(withJSONObject: payload)
        URLSession.shared.dataTask(with: req).resume()
    }
}

// MARK: - WKWebView Wrapper for Live Storefronts
struct StorefrontWebView: UIViewRepresentable {
    let url: URL
    let reloadTrigger: Int
    @Binding var isLoading: Bool
    @Binding var loadError: String?

    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.defaultWebpagePreferences.allowsContentJavaScript = true

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.backgroundColor = UIColor.white
        webView.scrollView.contentInset = UIEdgeInsets(top: 0, left: 0, bottom: 86, right: 0)
        webView.scrollView.scrollIndicatorInsets = UIEdgeInsets(top: 0, left: 0, bottom: 86, right: 0)
        webView.load(URLRequest(url: url))
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        if context.coordinator.lastReloadTrigger != reloadTrigger {
            context.coordinator.lastReloadTrigger = reloadTrigger
            webView.load(URLRequest(url: url))
        }
    }

    class Coordinator: NSObject, WKNavigationDelegate {
        var parent: StorefrontWebView
        var lastReloadTrigger: Int = 0

        init(_ parent: StorefrontWebView) {
            self.parent = parent
            self.lastReloadTrigger = parent.reloadTrigger
        }

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            DispatchQueue.main.async {
                self.parent.isLoading = true
                self.parent.loadError = nil
            }
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            DispatchQueue.main.async {
                self.parent.isLoading = false
            }
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            handleError(error)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            handleError(error)
        }

        private func handleError(_ error: Error) {
            let nsErr = error as NSError
            if nsErr.code == NSURLErrorCancelled { return }
            DispatchQueue.main.async {
                self.parent.isLoading = false
                self.parent.loadError = error.localizedDescription
            }
        }

        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
        ) {
            guard let targetURL = navigationAction.request.url else {
                decisionHandler(.allow)
                return
            }

            let scheme = (targetURL.scheme ?? "").lowercased()
            let host = (targetURL.host ?? "").lowercased()

            // Open Phone, WhatsApp, Email, SMS, and Google/Apple Maps natively outside the WebView
            if ["tel", "mailto", "sms", "whatsapp"].contains(scheme) ||
                host.contains("wa.me") ||
                host.contains("api.whatsapp.com") ||
                host.contains("maps.google.com") ||
                host.contains("maps.app.goo.gl") ||
                host.contains("maps.apple.com") ||
                (host.contains("google.com") && targetURL.path.contains("/maps")) ||
                (host.contains("search.google.com") && targetURL.path.contains("writereview")) {
                UIApplication.shared.open(targetURL)
                decisionHandler(.cancel)
                return
            }

            decisionHandler(.allow)
        }
    }
}

// MARK: - Slide-Up Quick Quote Enquiry Sheet (Triggered from Floating Contact Bar)
struct StorefrontQuoteSheet: View {
    let business: Business
    let onClose: () -> Void

    @State private var customerName: String = UserDefaults.standard.string(forKey: "userName") ?? ""
    @State private var customerPhone: String = ""
    @State private var message: String = ""
    @State private var isSubmitting: Bool = false
    @State private var showSuccess: Bool = false
    @State private var errorText: String? = nil

    var body: some View {
        VStack(spacing: 16) {
            Capsule().fill(Color.gray.opacity(0.35)).frame(width: 40, height: 5).padding(.top, 10)

            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Get Quote from \(business.name)")
                        .font(.system(size: 16, weight: .black))
                        .foregroundColor(.manaTextPrimary)
                        .lineLimit(1)
                    Text("Direct enquiry • Zero spam calls")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundColor(.manaEmerald)
                }
                Spacer()
                Button(action: onClose) {
                    Image(systemName: "xmark.circle.fill")
                        .font(.system(size: 22))
                        .foregroundColor(.manaTextSecondary)
                }
            }
            .padding(.horizontal, 16)

            if showSuccess {
                VStack(spacing: 12) {
                    Image(systemName: "checkmark.seal.fill")
                        .font(.system(size: 48))
                        .foregroundColor(.manaEmerald)
                    Text("Enquiry Sent!")
                        .font(.system(size: 18, weight: .black))
                        .foregroundColor(.manaTextPrimary)
                    Text("\(business.name) has received your request and will connect with you shortly.")
                        .font(.system(size: 13))
                        .foregroundColor(.manaTextSecondary)
                        .multilineTextAlignment(.center)
                    Button(action: onClose) {
                        Text("Back to Storefront")
                            .font(.system(size: 14, weight: .bold))
                            .foregroundColor(.white)
                            .padding(.horizontal, 24)
                            .padding(.vertical, 11)
                            .background(Color.manaViolet)
                            .cornerRadius(10)
                    }
                }
                .padding(24)
            } else {
                ScrollView {
                    VStack(spacing: 12) {
                        if let err = errorText {
                            Text(err)
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundColor(.red)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }

                        TextField("Your Full Name *", text: $customerName)
                            .font(.system(size: 14))
                            .foregroundColor(.manaTextPrimary)
                            .padding(12)
                            .background(Color.white)
                            .cornerRadius(10)
                            .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))

                        TextField("10-Digit Mobile Number *", text: $customerPhone)
                            .keyboardType(.phonePad)
                            .font(.system(size: 14))
                            .foregroundColor(.manaTextPrimary)
                            .padding(12)
                            .background(Color.white)
                            .cornerRadius(10)
                            .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))

                        TextField("Your requirement or service needed...", text: $message)
                            .font(.system(size: 14))
                            .foregroundColor(.manaTextPrimary)
                            .padding(12)
                            .background(Color.white)
                            .cornerRadius(10)
                            .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))

                        Button(action: submitQuote) {
                            HStack {
                                if isSubmitting {
                                    ProgressView().tint(.white)
                                } else {
                                    Image(systemName: "bolt.fill")
                                    Text("Send Quote Request →")
                                }
                            }
                            .font(.system(size: 14, weight: .bold))
                            .foregroundColor(.white)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 13)
                            .background(Color.manaViolet)
                            .cornerRadius(12)
                        }
                        .disabled(isSubmitting)
                    }
                    .padding(.horizontal, 16)
                }
            }

            Spacer()
        }
        .background(Color.manaBackground.ignoresSafeArea())
    }

    private func submitQuote() {
        let cleanName = customerName.trimmingCharacters(in: .whitespaces)
        let cleanPhone = customerPhone.trimmingCharacters(in: .whitespaces)
        if cleanName.isEmpty || cleanPhone.isEmpty {
            errorText = "Please enter your name and mobile number."
            return
        }
        guard let url = URL(string: "https://manacity.in/api/phase1/lead") else { return }

        isSubmitting = true
        errorText = nil
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let payload: [String: Any] = [
            "businessGroupId": business.id,
            "channel": "WEBSITE",
            "contactName": cleanName,
            "contactPhone": cleanPhone,
            "contactEmail": UserDefaults.standard.string(forKey: "userEmail") ?? "",
            "message": message.trimmingCharacters(in: .whitespaces).isEmpty
                ? "Quote request for \(business.name) from ManaCity iOS App"
                : message.trimmingCharacters(in: .whitespaces)
        ]
        req.httpBody = try? JSONSerialization.data(withJSONObject: payload)

        URLSession.shared.dataTask(with: req) { _, _, error in
            DispatchQueue.main.async {
                self.isSubmitting = false
                if let error = error {
                    self.errorText = "Network error: \(error.localizedDescription)"
                    return
                }
                self.showSuccess = true
            }
        }.resume()
    }
}
