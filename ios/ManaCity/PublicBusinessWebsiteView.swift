import SwiftUI

struct PublicBusinessWebsiteView: View {
    let business: Business
    let onClose: () -> Void

    @State private var customerName: String = ""
    @State private var customerPhone: String = ""
    @State private var message: String = ""
    @State private var isSubmitting: Bool = false
    @State private var showSuccessMessage: Bool = false

    var body: some View {
        VStack(spacing: 0) {
            // MARK: - Header
            HStack {
                Button(action: onClose) {
                    Image(systemName: "xmark")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundColor(.manaTextPrimary)
                        .padding(8)
                        .background(Color.manaSurfaceDark)
                        .clipShape(Circle())
                }

                Spacer()

                HStack(spacing: 6) {
                    if let url = fullImageUrl(business.logoUrl) {
                        AsyncImage(url: url) { img in
                            img.resizable().aspectRatio(contentMode: .fit).padding(2)
                        } placeholder: {
                            RoundedRectangle(cornerRadius: 6).fill(Color.manaViolet.opacity(0.2))
                        }
                        .frame(width: 28, height: 28)
                        .background(Color.white)
                        .clipShape(RoundedRectangle(cornerRadius: 6))
                    }
                    Text(business.name)
                        .font(.system(size: 15, weight: .bold))
                        .foregroundColor(.manaTextPrimary)
                }

                Spacer()

                if business.isProPlan && !business.phone.isEmpty {
                    Button(action: {
                        if let phoneUrl = URL(string: "tel://\(business.phone.replacingOccurrences(of: " ", with: ""))") {
                            UIApplication.shared.open(phoneUrl)
                        }
                    }) {
                        Image(systemName: "phone.fill")
                            .font(.system(size: 14))
                            .foregroundColor(.white)
                            .padding(8)
                            .background(Color.green)
                            .clipShape(Circle())
                    }
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .background(Color.manaSurfaceDark)

            // MARK: - Website Body Scroll
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    // Cover Photo & Overlapping Badge (strictly width-constrained so ScrollView never overflows)
                    ZStack(alignment: .bottomLeading) {
                        Group {
                            if let url = fullImageUrl(business.coverImage) {
                                AsyncImage(url: url) { phase in
                                    switch phase {
                                    case .success(let img):
                                        Color.white
                                            .overlay(
                                                img.resizable()
                                                    .scaledToFill()
                                                    .blur(radius: 14)
                                                    .opacity(0.32)
                                            )
                                            .overlay(
                                                img.resizable()
                                                    .scaledToFit()
                                                    .padding(.vertical, 6)
                                            )
                                            .clipped()
                                    default:
                                        LinearGradient(colors: [.manaViolet, .blue], startPoint: .topLeading, endPoint: .bottomTrailing)
                                    }
                                }
                            } else {
                                LinearGradient(colors: [.manaViolet, .blue], startPoint: .topLeading, endPoint: .bottomTrailing)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .frame(height: 190)
                        .clipped()

                        // Gradient Overlay
                        LinearGradient(colors: [.clear, .black.opacity(0.75)], startPoint: .top, endPoint: .bottom)
                            .frame(maxWidth: .infinity)
                            .frame(height: 190)

                        VStack(alignment: .leading, spacing: 4) {
                            HStack(spacing: 6) {
                                Text(business.category)
                                    .font(.system(size: 10, weight: .bold))
                                    .foregroundColor(.white)
                                    .padding(.horizontal, 8)
                                    .padding(.vertical, 4)
                                    .background(Color.blue)
                                    .cornerRadius(12)

                                if business.isVerified {
                                    HStack(spacing: 3) {
                                        Image(systemName: "checkmark.shield.fill")
                                            .font(.system(size: 10))
                                        Text("Verified")
                                            .font(.system(size: 10, weight: .bold))
                                    }
                                    .foregroundColor(.white)
                                    .padding(.horizontal, 8)
                                    .padding(.vertical, 4)
                                    .background(Color.green)
                                    .cornerRadius(12)
                                }
                            }

                            Text(business.name)
                                .font(.system(size: 22, weight: .black))
                                .foregroundColor(.white)

                            HStack(spacing: 8) {
                                HStack(spacing: 3) {
                                    Image(systemName: "star.fill").foregroundColor(.yellow).font(.system(size: 11))
                                    Text(String(format: "%.1f", business.rating)).font(.system(size: 12, weight: .bold)).foregroundColor(.white)
                                    Text("(\(business.reviewCount) Reviews)").font(.system(size: 11)).foregroundColor(.white.opacity(0.8))
                                }
                                Text("•").foregroundColor(.white.opacity(0.6))
                                Text(business.city).font(.system(size: 12)).foregroundColor(.white.opacity(0.9))
                            }
                        }
                        .padding(16)
                    }

                    // Quick Action Contact Bar (Pro Plan gated) + Live Web Storefront Link
                    VStack(spacing: 10) {
                        if business.isProPlan && !business.phone.isEmpty {
                            HStack(spacing: 10) {
                                Button(action: {
                                    if let phoneUrl = URL(string: "tel://\(business.phone.replacingOccurrences(of: " ", with: ""))") {
                                        UIApplication.shared.open(phoneUrl)
                                    }
                                }) {
                                    HStack {
                                        Image(systemName: "phone.fill")
                                        Text("Call Now")
                                    }
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundColor(.white)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 10)
                                    .background(Color.green)
                                    .cornerRadius(10)
                                }

                                Button(action: {
                                    if let waUrl = URL(string: "https://wa.me/\(business.phone.replacingOccurrences(of: " ", with: "").replacingOccurrences(of: "+", with: ""))") {
                                        UIApplication.shared.open(waUrl)
                                    }
                                }) {
                                    HStack {
                                        Image(systemName: "message.fill")
                                        Text("WhatsApp")
                                    }
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundColor(.white)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 10)
                                    .background(Color(red: 0.15, green: 0.83, blue: 0.40))
                                    .cornerRadius(10)
                                }
                            }
                        }

                        Button(action: {
                            let targetSlug = !business.slug.isEmpty ? business.slug : business.id
                            if let url = URL(string: "https://manacity.in/site/\(targetSlug)") {
                                UIApplication.shared.open(url)
                            }
                        }) {
                            HStack {
                                Image(systemName: "globe")
                                Text("Open Full ManaCity Storefront ↗")
                            }
                            .font(.system(size: 13, weight: .bold))
                            .foregroundColor(.manaViolet)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(Color.manaViolet.opacity(0.12))
                            .cornerRadius(10)
                            .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaViolet.opacity(0.35), lineWidth: 1))
                        }
                    }
                    .padding(.horizontal, 16)

                    // Address & Info Card
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Address & Location")
                            .font(.system(size: 15, weight: .bold))
                            .foregroundColor(.manaTextPrimary)

                        HStack(alignment: .top, spacing: 10) {
                            Image(systemName: "mappin.circle.fill")
                                .font(.system(size: 18))
                                .foregroundColor(.manaViolet)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(business.address)
                                    .font(.system(size: 13))
                                    .foregroundColor(.manaTextPrimary)
                                Text("\(business.city.capitalized), Andhra Pradesh")
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaTextSecondary)
                            }
                        }
                    }
                    .padding(14)
                    .background(Color.manaSurfaceDark)
                    .cornerRadius(14)
                    .padding(.horizontal, 16)

                    // Services & Products (Live from business listing instead of hardcoded SEO items)
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Products & Services Offered")
                            .font(.system(size: 15, weight: .bold))
                            .foregroundColor(.manaTextPrimary)

                        let serviceChips = business.description
                            .split(separator: ",")
                            .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
                            .filter { !$0.isEmpty }

                        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                            ForEach(serviceChips.isEmpty ? [business.category, "Direct Service Delivery", "Verified Local Business"] : serviceChips, id: \.self) { svc in
                                HStack {
                                    Image(systemName: "checkmark.circle.fill")
                                        .foregroundColor(.manaViolet)
                                        .font(.system(size: 12))
                                    Text(svc)
                                        .font(.system(size: 12, weight: .semibold))
                                        .foregroundColor(.manaTextPrimary)
                                        .lineLimit(2)
                                    Spacer()
                                }
                                .padding(10)
                                .background(Color.manaSurfaceDark)
                                .cornerRadius(8)
                            }
                        }
                    }
                    .padding(.horizontal, 16)

                    // Send Inquiry Form
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Get Best Price Quote")
                            .font(.system(size: 15, weight: .bold))
                            .foregroundColor(.manaTextPrimary)

                        if showSuccessMessage {
                            HStack {
                                Image(systemName: "checkmark.circle.fill").foregroundColor(.green)
                                Text("Inquiry sent successfully! Business owner will call you shortly.").font(.system(size: 13, weight: .bold)).foregroundColor(.green)
                            }
                            .padding(12)
                            .background(Color.green.opacity(0.12))
                            .cornerRadius(10)
                        } else {
                            TextField("Your Full Name *", text: $customerName)
                                .font(.system(size: 14))
                                .foregroundColor(.manaTextPrimary)
                                .padding(12)
                                .background(Color.white)
                                .cornerRadius(10)
                                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))

                            TextField("Your 10-Digit Phone Number *", text: $customerPhone)
                                .keyboardType(.phonePad)
                                .font(.system(size: 14))
                                .foregroundColor(.manaTextPrimary)
                                .padding(12)
                                .background(Color.white)
                                .cornerRadius(10)
                                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))

                            TextField("What service or product do you need? (Optional)", text: $message)
                                .font(.system(size: 14))
                                .foregroundColor(.manaTextPrimary)
                                .padding(12)
                                .background(Color.white)
                                .cornerRadius(10)
                                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))

                            Button(action: submitEnquiry) {
                                HStack {
                                    if isSubmitting {
                                        ProgressView().tint(.white)
                                    } else {
                                        Image(systemName: "bolt.fill")
                                        Text("Send Instant Inquiry")
                                    }
                                }
                                .font(.system(size: 14, weight: .bold))
                                .foregroundColor(.white)
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 12)
                                .background(Color.manaViolet)
                                .cornerRadius(10)
                            }
                            .disabled(isSubmitting || customerName.trimmingCharacters(in: .whitespaces).isEmpty || customerPhone.trimmingCharacters(in: .whitespaces).isEmpty)
                        }
                    }
                    .padding(14)
                    .background(Color.manaSurfaceDark)
                    .cornerRadius(14)
                    .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.manaBorder, lineWidth: 1))
                    .padding(.horizontal, 16)
                    .padding(.bottom, 28)
                }
                .frame(maxWidth: .infinity)
            }
        }
        .background(Color.manaBackground.ignoresSafeArea())
    }

    private func submitEnquiry() {
        let cleanName = customerName.trimmingCharacters(in: .whitespaces)
        let cleanPhone = customerPhone.trimmingCharacters(in: .whitespaces)
        guard !cleanName.isEmpty, !cleanPhone.isEmpty,
              let url = URL(string: "https://manacity.in/api/phase1/lead") else { return }

        isSubmitting = true
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let payload: [String: Any] = [
            "businessGroupId": business.id,
            "channel": "WEBSITE",
            "contactName": cleanName,
            "contactPhone": cleanPhone,
            "message": message.trimmingCharacters(in: .whitespaces).isEmpty
                ? "Quote enquiry for \(business.name) from ManaCity iOS App"
                : message.trimmingCharacters(in: .whitespaces)
        ]
        req.httpBody = try? JSONSerialization.data(withJSONObject: payload)

        URLSession.shared.dataTask(with: req) { _, _, _ in
            DispatchQueue.main.async {
                self.isSubmitting = false
                self.showSuccessMessage = true
            }
        }.resume()
    }
}
