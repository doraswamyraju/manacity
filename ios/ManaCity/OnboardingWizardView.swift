import SwiftUI

struct GooglePlacePrediction: Identifiable {
    let id: String
    let placeId: String
    let name: String
    let description: String
}

struct ExistingClaimBusinessInfo {
    let id: String
    let slug: String
    let name: String
    let message: String
}

struct OnboardingWizardView: View {
    let onComplete: () -> Void
    let onCancel: () -> Void

    @Environment(\.openURL) private var openURL

    @State private var currentStep: Int = 1
    @State private var businessGroupId: String? = nil
    @State private var isLoadingState: Bool = false

    // Google Places Search & Import
    @State private var placesQuery: String = ""
    @State private var predictions: [GooglePlacePrediction] = []
    @State private var selectedPlaceId: String? = nil
    @State private var isSearchingPlaces: Bool = false
    @State private var isImportingPlace: Bool = false
    @State private var importSuccessMessage: String? = nil
    @State private var existingClaimInfo: ExistingClaimBusinessInfo? = nil

    // Step 1: Business Information
    @State private var businessName: String = ""
    @State private var category: String = "Corporate & Soft Skills Trainers"
    @State private var description: String = ""
    @State private var yearStarted: String = ""
    @State private var logoUrl: String = ""
    @State private var coverImageUrl: String = ""

    // Step 2: Contact Details
    @State private var mobileNumber: String = ""
    @State private var whatsAppNumber: String = ""
    @State private var email: String = ""
    @State private var website: String = ""

    // Step 3: Address
    @State private var city: String = "Tirupati"
    @State private var stateName: String = "Andhra Pradesh"
    @State private var areaLocality: String = ""
    @State private var fullAddress: String = ""
    @State private var pinCode: String = ""
    @State private var googleMapsLink: String = ""
    @State private var googleReviewUrl: String = ""

    // Step 4: Products & Services
    @State private var newService: String = ""
    @State private var servicesList: [String] = []

    // Step 5: Social Links & Website Info
    @State private var socialInstagram: String = ""
    @State private var socialFacebook: String = ""
    @State private var socialYouTube: String = ""
    @State private var socialLinkedIn: String = ""

    @State private var isSavingStep: Bool = false
    @State private var isSubmitting: Bool = false
    @State private var errorMessage: String? = nil

    @State private var categories: [String] = [
        "Corporate & Soft Skills Trainers",
        "Digital Marketing",
        "Clinics & Health",
        "Restaurants & Food",
        "Real Estate & Builders",
        "Home Services",
        "Education & Coaching",
        "Travel & Cabs",
        "Hotels & Lodging",
        "CA & Tax Consultants",
        "Beauty & Spa",
        "General Business"
    ]

    var body: some View {
        VStack(spacing: 0) {
            // MARK: - Header
            HStack {
                Button(action: onCancel) {
                    Image(systemName: "xmark")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundColor(.manaTextPrimary)
                        .padding(8)
                        .background(Color.manaSurfaceDark)
                        .clipShape(Circle())
                }

                Spacer()

                Text("Business Onboarding")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundColor(.manaTextPrimary)

                Spacer()

                Text("Step \(currentStep)/6")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundColor(.manaViolet)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 4)
                    .background(Color.manaViolet.opacity(0.12))
                    .cornerRadius(12)
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 12)
            .background(Color.manaSurfaceDark)

            // MARK: - Step Progress Indicator Bar
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Rectangle()
                        .fill(Color.manaBorder)
                        .frame(height: 4)
                    Rectangle()
                        .fill(LinearGradient(colors: [.manaViolet, .manaTeal], startPoint: .leading, endPoint: .trailing))
                        .frame(width: geo.size.width * (CGFloat(currentStep) / 6.0), height: 4)
                }
            }
            .frame(height: 4)

            // MARK: - Scrollable Step Content
            if isLoadingState {
                Spacer()
                ProgressView("Loading business profile...")
                Spacer()
            } else {
                ScrollView {
                    VStack(alignment: .leading, spacing: 20) {
                        if let err = errorMessage {
                            HStack(alignment: .top, spacing: 8) {
                                Image(systemName: "exclamationmark.triangle.fill")
                                    .foregroundColor(.red)
                                Text(err)
                                    .font(.system(size: 13, weight: .medium))
                                    .foregroundColor(.red)
                            }
                            .padding(12)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color.red.opacity(0.1))
                            .cornerRadius(10)
                        }

                        if currentStep == 1 {
                            step1BusinessInfoView
                        } else if currentStep == 2 {
                            step2ContactView
                        } else if currentStep == 3 {
                            step3AddressView
                        } else if currentStep == 4 {
                            step4ServicesView
                        } else if currentStep == 5 {
                            step5SocialLinksView
                        } else {
                            step6ReviewAndSubmitView
                        }
                    }
                    .padding(16)
                }
            }

            // MARK: - Navigation Control Footer
            HStack(spacing: 12) {
                if currentStep > 1 {
                    Button(action: { currentStep -= 1 }) {
                        Text("Back")
                            .font(.system(size: 14, weight: .bold))
                            .foregroundColor(.manaTextPrimary)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Color.manaSurfaceDark)
                            .cornerRadius(12)
                            .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.manaBorder, lineWidth: 1))
                    }
                    .disabled(isSavingStep || isSubmitting)
                }

                Button(action: {
                    if currentStep < 6 {
                        if validateStep() {
                            saveStepAndAdvance(nextStep: currentStep + 1)
                        }
                    } else {
                        submitOnboarding()
                    }
                }) {
                    HStack {
                        if isSavingStep || isSubmitting {
                            ProgressView().tint(.white)
                        } else {
                            Text(currentStep == 6 ? "Save & Proceed to Payment →" : "Save & Continue")
                                .font(.system(size: 14, weight: .bold))
                            if currentStep < 6 {
                                Image(systemName: "arrow.right")
                                    .font(.system(size: 13, weight: .bold))
                            }
                        }
                    }
                    .foregroundColor(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(LinearGradient(colors: [.manaViolet, .manaTeal], startPoint: .leading, endPoint: .trailing))
                    .cornerRadius(12)
                }
                .disabled(isSavingStep || isSubmitting)
            }
            .padding(16)
            .background(Color.manaSurfaceDark)
        }
        .background(Color.manaBackground.ignoresSafeArea())
        .onAppear {
            fetchLiveCategories()
            fetchOnboardingState()
        }
    }

    // MARK: - Step 1: Business Profile + 1-Click Google Places Import
    private var step1BusinessInfoView: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Step 1: Business Information")
                .font(.system(size: 20, weight: .bold))
                .foregroundColor(.manaTextPrimary)
            Text("Auto-fill from Google Business Profile or enter your details manually.")
                .font(.system(size: 13))
                .foregroundColor(.manaTextSecondary)

            // Google Places 1-Click Import Box
            VStack(alignment: .leading, spacing: 10) {
                HStack(spacing: 6) {
                    Image(systemName: "bolt.fill")
                        .foregroundColor(.manaViolet)
                    Text("1-Click Import from Google Places")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundColor(.manaViolet)
                }

                HStack(spacing: 8) {
                    TextField("Search business in Tirupati...", text: $placesQuery)
                        .font(.system(size: 14))
                        .padding(11)
                        .background(Color.white)
                        .cornerRadius(10)
                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaViolet.opacity(0.6), lineWidth: 1.5))
                        .foregroundColor(.manaTextPrimary)
                        .onChange(of: placesQuery) { newValue in
                            selectedPlaceId = nil
                            existingClaimInfo = nil
                            searchGooglePlaces(query: newValue)
                        }

                    Button(action: { importSelectedGooglePlace() }) {
                        if isImportingPlace {
                            ProgressView().tint(.white)
                                .frame(width: 72, height: 42)
                                .background(Color.manaViolet)
                                .cornerRadius(10)
                        } else {
                            Text("Import")
                                .font(.system(size: 13, weight: .bold))
                                .foregroundColor(.white)
                                .padding(.horizontal, 14)
                                .frame(height: 42)
                                .background(Color.manaViolet)
                                .cornerRadius(10)
                        }
                    }
                    .disabled(isImportingPlace || placesQuery.trimmingCharacters(in: .whitespaces).isEmpty)
                }

                if isSearchingPlaces {
                    HStack(spacing: 6) {
                        ProgressView().scaleEffect(0.8)
                        Text("Searching Google Places...")
                            .font(.system(size: 12))
                            .foregroundColor(.manaViolet)
                    }
                }

                if !predictions.isEmpty {
                    VStack(spacing: 0) {
                        ForEach(predictions) { pred in
                            Button(action: {
                                placesQuery = pred.name
                                selectedPlaceId = pred.placeId
                                predictions = []
                            }) {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(pred.name)
                                        .font(.system(size: 13, weight: .bold))
                                        .foregroundColor(.manaTextPrimary)
                                    Text(pred.description)
                                        .font(.system(size: 11))
                                        .foregroundColor(.manaTextSecondary)
                                        .lineLimit(2)
                                }
                                .padding(10)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(Color.white)
                            }
                            Divider()
                        }
                    }
                    .cornerRadius(10)
                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaViolet.opacity(0.4), lineWidth: 1))
                }

                if let claim = existingClaimInfo {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Business Already Listed on ManaCity")
                            .font(.system(size: 13, weight: .bold))
                            .foregroundColor(.orange)
                        Text(claim.message)
                            .font(.system(size: 12))
                            .foregroundColor(.manaTextSecondary)
                        Button(action: {
                            let slugOrId = !claim.slug.isEmpty ? claim.slug : claim.id
                            if let url = URL(string: "https://manacity.in/claim/\(slugOrId)") {
                                openURL(url)
                            }
                        }) {
                            Text("Claim & Activate Existing Profile →")
                                .font(.system(size: 12, weight: .bold))
                                .foregroundColor(.white)
                                .padding(.horizontal, 12)
                                .padding(.vertical, 8)
                                .background(Color.orange)
                                .cornerRadius(8)
                        }
                    }
                    .padding(10)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.orange.opacity(0.12))
                    .cornerRadius(10)
                }

                if let msg = importSuccessMessage {
                    HStack(spacing: 6) {
                        Image(systemName: "checkmark.circle.fill")
                            .foregroundColor(.manaEmerald)
                        Text(msg)
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundColor(.manaEmerald)
                    }
                }
            }
            .padding(14)
            .background(Color.manaViolet.opacity(0.08))
            .cornerRadius(14)
            .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.manaViolet.opacity(0.45), lineWidth: 1.5))

            CustomFormField(label: "Business Name *", placeholder: "e.g. Rajugari Ventures", text: $businessName)

            VStack(alignment: .leading, spacing: 6) {
                Text("Category *")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundColor(.manaTextPrimary)
                Picker("Category", selection: $category) {
                    ForEach(categories, id: \.self) { cat in
                        Text(cat).tag(cat)
                    }
                }
                .pickerStyle(.menu)
                .padding(10)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color.manaSurfaceDark)
                .cornerRadius(10)
                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1))
            }

            CustomFormField(label: "Short Description", placeholder: "Describe your products or services...", text: $description)
            CustomFormField(label: "Year Started (Optional)", placeholder: "e.g. 2020", text: $yearStarted)
            CustomFormField(label: "Logo Image URL (Optional)", placeholder: "https://example.com/logo.png", text: $logoUrl)
            CustomFormField(label: "Cover Banner Image URL (Optional)", placeholder: "https://example.com/banner.jpg", text: $coverImageUrl)
        }
    }

    // MARK: - Step 2: Contact Information
    private var step2ContactView: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Step 2: Contact & Leads")
                .font(.system(size: 20, weight: .bold))
                .foregroundColor(.manaTextPrimary)
            Text("How customers reach your business once your package is active and approved.")
                .font(.system(size: 13))
                .foregroundColor(.manaTextSecondary)

            CustomFormField(label: "Mobile Number *", placeholder: "9876543210", text: $mobileNumber)
            CustomFormField(label: "WhatsApp Number", placeholder: "9876543210", text: $whatsAppNumber)
            CustomFormField(label: "Business Email", placeholder: "contact@mybusiness.com", text: $email)
            CustomFormField(label: "Existing Website (Optional)", placeholder: "https://mybusiness.com", text: $website)
        }
    }

    // MARK: - Step 3: Address & Location
    private var step3AddressView: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Step 3: Business Location")
                .font(.system(size: 20, weight: .bold))
                .foregroundColor(.manaTextPrimary)
            Text("Help local customers find your office, shop, or clinic.")
                .font(.system(size: 13))
                .foregroundColor(.manaTextSecondary)

            CustomFormField(label: "City *", placeholder: "Tirupati", text: $city)
            CustomFormField(label: "State", placeholder: "Andhra Pradesh", text: $stateName)
            CustomFormField(label: "Area / Locality", placeholder: "e.g. Air Bypass Road, KT Road", text: $areaLocality)
            CustomFormField(label: "Full Street Address", placeholder: "Door No. 12-34, Main Road...", text: $fullAddress)
            CustomFormField(label: "PIN Code", placeholder: "517501", text: $pinCode)
            CustomFormField(label: "Google Maps Link (Optional)", placeholder: "https://maps.app.goo.gl/...", text: $googleMapsLink)
        }
    }

    // MARK: - Step 4: Products & Services
    private var step4ServicesView: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Step 4: Key Services / Products")
                .font(.system(size: 20, weight: .bold))
                .foregroundColor(.manaTextPrimary)
            Text("Add the main services or products customers search for.")
                .font(.system(size: 13))
                .foregroundColor(.manaTextSecondary)

            HStack {
                TextField("Add service (e.g. Corporate Training)", text: $newService)
                    .font(.system(size: 14))
                    .padding(12)
                    .background(Color.manaSurfaceDark)
                    .cornerRadius(10)
                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1))

                Button(action: {
                    let trimmed = newService.trimmingCharacters(in: .whitespaces)
                    if !trimmed.isEmpty && !servicesList.contains(trimmed) {
                        servicesList.append(trimmed)
                        newService = ""
                    }
                }) {
                    Image(systemName: "plus")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundColor(.white)
                        .padding(12)
                        .background(Color.manaViolet)
                        .cornerRadius(10)
                }
            }

            if servicesList.isEmpty {
                Text("Optional: You can also pick from the Master Catalog Library inside your dashboard later.")
                    .font(.system(size: 12))
                    .foregroundColor(.manaTextSecondary)
            } else {
                VStack(alignment: .leading, spacing: 8) {
                    ForEach(servicesList, id: \.self) { item in
                        HStack {
                            Image(systemName: "checkmark.circle.fill")
                                .foregroundColor(.manaEmerald)
                            Text(item)
                                .font(.system(size: 14, weight: .medium))
                                .foregroundColor(.manaTextPrimary)
                            Spacer()
                            Button(action: {
                                servicesList.removeAll(where: { $0 == item })
                            }) {
                                Image(systemName: "trash")
                                    .font(.system(size: 13))
                                    .foregroundColor(.red)
                            }
                        }
                        .padding(10)
                        .background(Color.manaSurfaceDark)
                        .cornerRadius(10)
                    }
                }
            }
        }
    }

    // MARK: - Step 5: Social Links
    private var step5SocialLinksView: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Step 5: Social & Review Links")
                .font(.system(size: 20, weight: .bold))
                .foregroundColor(.manaTextPrimary)
            Text("Optional links displayed on your ManaCity storefront page.")
                .font(.system(size: 13))
                .foregroundColor(.manaTextSecondary)

            CustomFormField(label: "Instagram URL", placeholder: "https://instagram.com/...", text: $socialInstagram)
            CustomFormField(label: "Facebook URL", placeholder: "https://facebook.com/...", text: $socialFacebook)
            CustomFormField(label: "YouTube URL", placeholder: "https://youtube.com/...", text: $socialYouTube)
            CustomFormField(label: "LinkedIn URL", placeholder: "https://linkedin.com/...", text: $socialLinkedIn)
            CustomFormField(label: "Google Review Link", placeholder: "https://search.google.com/local/writereview?...", text: $googleReviewUrl)
        }
    }

    // MARK: - Step 6: Review & Submit for Package Activation + Super Admin Approval
    private var step6ReviewAndSubmitView: some View {
        VStack(spacing: 16) {
            ZStack {
                Circle()
                    .fill(Color.manaEmerald.opacity(0.14))
                    .frame(width: 78, height: 78)
                Image(systemName: "checkmark.shield.fill")
                    .font(.system(size: 42))
                    .foregroundColor(.manaEmerald)
            }

            Text("Review & Submit Profile")
                .font(.system(size: 22, weight: .black))
                .foregroundColor(.manaTextPrimary)

            Text("Your profile '\(businessName.isEmpty ? "My Business" : businessName)' is saved privately until you activate your ManaCity Pro package (₹3,000 Standard Pro or ₹6,000 Pro + LetsTrack) and Super Admin approves it.")
                .font(.system(size: 13))
                .foregroundColor(.manaTextSecondary)
                .multilineTextAlignment(.center)

            VStack(alignment: .leading, spacing: 10) {
                SummaryRow(label: "Business", value: businessName)
                SummaryRow(label: "Category", value: category)
                SummaryRow(label: "Mobile", value: mobileNumber)
                SummaryRow(label: "Location", value: [areaLocality, city].filter { !$0.isEmpty }.joined(separator: ", "))
                SummaryRow(label: "Services", value: servicesList.isEmpty ? "To be added in dashboard" : servicesList.joined(separator: ", "))
            }
            .padding(14)
            .background(Color.manaSurfaceDark)
            .cornerRadius(12)
            .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.manaBorder, lineWidth: 1))
        }
        .padding(.vertical, 8)
    }

    // MARK: - Validation
    private func validateStep() -> Bool {
        errorMessage = nil
        if currentStep == 1 && businessName.trimmingCharacters(in: .whitespaces).isEmpty {
            errorMessage = "Please enter your Business Name."
            return false
        }
        if currentStep == 2 && mobileNumber.trimmingCharacters(in: .whitespaces).isEmpty {
            errorMessage = "Please enter your Mobile Number."
            return false
        }
        return true
    }

    // MARK: - Live API Networking
    private func fetchLiveCategories() {
        guard let url = URL(string: "https://manacity.in/api/public/categories") else { return }
        URLSession.shared.dataTask(with: url) { data, _, _ in
            DispatchQueue.main.async {
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let list = json["categories"] as? [[String: Any]] else { return }
                let names = list.compactMap { $0["name"] as? String }.filter { !$0.isEmpty }
                if !names.isEmpty {
                    var merged = names
                    for c in self.categories where !merged.contains(c) {
                        merged.append(c)
                    }
                    self.categories = merged
                    if !merged.contains(self.category), let first = merged.first {
                        self.category = first
                    }
                }
            }
        }.resume()
    }

    private func fetchOnboardingState() {
        guard let token = UserDefaults.standard.string(forKey: "userToken"), !token.isEmpty,
              let url = URL(string: "https://manacity.in/api/business/onboarding-state") else { return }

        isLoadingState = true
        var req = URLRequest(url: url)
        req.httpMethod = "GET"
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        URLSession.shared.dataTask(with: req) { data, _, _ in
            DispatchQueue.main.async {
                self.isLoadingState = false
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let bg = json["businessGroup"] as? [String: Any] else { return }

                self.businessGroupId = bg["id"] as? String
                if let n = bg["name"] as? String, !n.isEmpty { self.businessName = n }
                if let cat = bg["category"] as? String, !cat.isEmpty {
                    if !self.categories.contains(cat) { self.categories.insert(cat, at: 0) }
                    self.category = cat
                }
                if let desc = bg["description"] as? String { self.description = desc }
                if let yr = bg["yearStarted"] as? Int { self.yearStarted = String(yr) }
                if let logo = bg["logoUrl"] as? String { self.logoUrl = logo }
                if let cov = bg["coverImageUrl"] as? String { self.coverImageUrl = cov }
                if let mob = bg["mobileNumber"] as? String { self.mobileNumber = mob }
                if let wa = bg["whatsAppNumber"] as? String { self.whatsAppNumber = wa }
                if let em = bg["email"] as? String { self.email = em }
                if let web = bg["website"] as? String { self.website = web }
                if let c = bg["city"] as? String, !c.isEmpty { self.city = c.capitalized }
                if let st = bg["state"] as? String, !st.isEmpty { self.stateName = st }
                if let area = bg["areaLocality"] as? String { self.areaLocality = area }
                if let addr = bg["address"] as? String { self.fullAddress = addr }
                if let pin = bg["pinCode"] as? String { self.pinCode = pin }
                if let gmap = bg["googleMapsLink"] as? String { self.googleMapsLink = gmap }
                if let grev = bg["googleReviewUrl"] as? String { self.googleReviewUrl = grev }
                if let svcs = bg["services"] as? [[String: Any]] {
                    self.servicesList = svcs.compactMap { $0["name"] as? String }
                }
                if let ig = bg["socialInstagram"] as? String { self.socialInstagram = ig }
                if let fb = bg["socialFacebook"] as? String { self.socialFacebook = fb }
                if let yt = bg["socialYouTube"] as? String { self.socialYouTube = yt }
                if let li = bg["socialLinkedIn"] as? String { self.socialLinkedIn = li }

                let isComplete = bg["isSetupComplete"] as? Bool ?? false
                if !isComplete, let savedStep = bg["setupStep"] as? Int, savedStep >= 1 && savedStep <= 6 {
                    self.currentStep = savedStep
                }
            }
        }.resume()
    }

    private func searchGooglePlaces(query: String) {
        let trimmed = query.trimmingCharacters(in: .whitespaces)
        guard trimmed.count >= 2 else {
            predictions = []
            return
        }
        guard let encoded = trimmed.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed),
              let url = URL(string: "https://manacity.in/api/phase1/google-places/autocomplete?input=\(encoded)") else { return }

        isSearchingPlaces = true
        URLSession.shared.dataTask(with: url) { data, _, _ in
            DispatchQueue.main.async {
                self.isSearchingPlaces = false
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let list = json["predictions"] as? [[String: Any]] else {
                    self.predictions = []
                    return
                }
                self.predictions = list.compactMap { item in
                    guard let pid = item["placeId"] as? String,
                          let pName = item["name"] as? String else { return nil }
                    return GooglePlacePrediction(
                        id: pid,
                        placeId: pid,
                        name: pName,
                        description: item["description"] as? String ?? ""
                    )
                }
            }
        }.resume()
    }

    private func importSelectedGooglePlace() {
        let trimmed = placesQuery.trimmingCharacters(in: .whitespaces)
        guard !trimmed.isEmpty else { return }
        isImportingPlace = true
        errorMessage = nil
        importSuccessMessage = nil
        existingClaimInfo = nil

        if let pid = selectedPlaceId,
           let checkUrl = URL(string: "https://manacity.in/api/claims/check-exists?googlePlaceId=\(pid)") {
            URLSession.shared.dataTask(with: checkUrl) { data, _, _ in
                DispatchQueue.main.async {
                    if let data = data,
                       let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                       let exists = json["exists"] as? Bool, exists,
                       let info = json["businessInfo"] as? [String: Any] {
                        self.isImportingPlace = false
                        self.existingClaimInfo = ExistingClaimBusinessInfo(
                            id: info["businessGroupId"] as? String ?? "",
                            slug: info["slug"] as? String ?? "",
                            name: info["name"] as? String ?? trimmed,
                            message: json["message"] as? String ?? "This business already exists on ManaCity. Claim ownership to manage it."
                        )
                        return
                    }
                    self.performGooglePlacesImportCall(query: trimmed, placeId: pid)
                }
            }.resume()
        } else {
            performGooglePlacesImportCall(query: trimmed, placeId: nil)
        }
    }

    private func performGooglePlacesImportCall(query: String, placeId: String?) {
        guard let token = UserDefaults.standard.string(forKey: "userToken"),
              let url = URL(string: "https://manacity.in/api/phase1/google-places/import") else {
            isImportingPlace = false
            return
        }

        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        var body: [String: Any] = ["businessName": query]
        if let pid = placeId { body["placeId"] = pid }
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: req) { data, _, error in
            DispatchQueue.main.async {
                self.isImportingPlace = false
                if let error = error {
                    self.errorMessage = "Import failed: \(error.localizedDescription)"
                    return
                }
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    self.errorMessage = "Could not import from Google Places. Please fill manually."
                    return
                }
                if let errText = json["error"] as? String {
                    self.errorMessage = errText
                    return
                }
                if let dataObj = json["data"] as? [String: Any] {
                    if let bg = dataObj["businessGroup"] as? [String: Any], let bgId = bg["id"] as? String {
                        self.businessGroupId = bgId
                    }
                    if let place = dataObj["importedPlace"] as? [String: Any] {
                        let parsed = place["parsedAddress"] as? [String: Any] ?? [:]
                        if let n = place["name"] as? String, !n.isEmpty { self.businessName = n }
                        if let cat = place["category"] as? String, !cat.isEmpty {
                            if !self.categories.contains(cat) { self.categories.insert(cat, at: 0) }
                            self.category = cat
                        }
                        if let rating = place["rating"] as? Double {
                            self.description = "Official Google Business profile for \(self.businessName). Rating: \(rating)/5."
                        } else {
                            self.description = "Official Google Business profile for \(self.businessName)."
                        }
                        if let ph = place["phone"] as? String, !ph.isEmpty {
                            self.mobileNumber = ph
                            if self.whatsAppNumber.isEmpty { self.whatsAppNumber = ph }
                        }
                        if let web = place["website"] as? String { self.website = web }
                        if let street = parsed["street"] as? String, !street.isEmpty {
                            self.fullAddress = street
                        } else if let addr = place["address"] as? String {
                            self.fullAddress = addr
                        }
                        if let c = parsed["city"] as? String, !c.isEmpty { self.city = c }
                        if let st = parsed["state"] as? String, !st.isEmpty { self.stateName = st }
                        if let pin = parsed["pinCode"] as? String, !pin.isEmpty { self.pinCode = pin }
                        if let rev = place["googleReviewUrl"] as? String { self.googleReviewUrl = rev }
                        self.importSuccessMessage = "Imported name, address & contact details from Google Places!"
                    }
                }
            }
        }.resume()
    }

    private func buildStepPayload() -> [String: Any] {
        var data: [String: Any] = [
            "name": businessName.trimmingCharacters(in: .whitespaces),
            "category": category,
            "description": description.trimmingCharacters(in: .whitespaces),
            "yearStarted": yearStarted.trimmingCharacters(in: .whitespaces),
            "logoUrl": logoUrl.trimmingCharacters(in: .whitespaces),
            "coverImageUrl": coverImageUrl.trimmingCharacters(in: .whitespaces),
            "mobileNumber": mobileNumber.trimmingCharacters(in: .whitespaces),
            "whatsAppNumber": (whatsAppNumber.isEmpty ? mobileNumber : whatsAppNumber).trimmingCharacters(in: .whitespaces),
            "email": email.trimmingCharacters(in: .whitespaces),
            "website": website.trimmingCharacters(in: .whitespaces),
            "city": city.trimmingCharacters(in: .whitespaces).lowercased(),
            "state": stateName.trimmingCharacters(in: .whitespaces),
            "country": "India",
            "areaLocality": areaLocality.trimmingCharacters(in: .whitespaces),
            "address": fullAddress.trimmingCharacters(in: .whitespaces),
            "pinCode": pinCode.trimmingCharacters(in: .whitespaces),
            "googleMapsLink": googleMapsLink.trimmingCharacters(in: .whitespaces),
            "googleReviewUrl": googleReviewUrl.trimmingCharacters(in: .whitespaces),
            "servicesOffered": servicesList,
            "socialInstagram": socialInstagram.trimmingCharacters(in: .whitespaces),
            "socialFacebook": socialFacebook.trimmingCharacters(in: .whitespaces),
            "socialYouTube": socialYouTube.trimmingCharacters(in: .whitespaces),
            "socialLinkedIn": socialLinkedIn.trimmingCharacters(in: .whitespaces)
        ]
        if let pid = selectedPlaceId { data["googlePlaceId"] = pid }
        return data
    }

    private func saveStepAndAdvance(nextStep: Int) {
        guard let token = UserDefaults.standard.string(forKey: "userToken"),
              let url = URL(string: "https://manacity.in/api/business/save-step") else {
            currentStep = nextStep
            return
        }

        isSavingStep = true
        errorMessage = nil
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        var payload: [String: Any] = [
            "step": nextStep,
            "data": buildStepPayload()
        ]
        if let bgId = businessGroupId { payload["businessGroupId"] = bgId }
        req.httpBody = try? JSONSerialization.data(withJSONObject: payload)

        URLSession.shared.dataTask(with: req) { data, _, error in
            DispatchQueue.main.async {
                self.isSavingStep = false
                if let error = error {
                    self.errorMessage = "Could not save progress: \(error.localizedDescription)"
                    return
                }
                if let data = data,
                   let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
                    if let errText = json["error"] as? String {
                        self.errorMessage = errText
                        return
                    }
                    if let bg = json["businessGroup"] as? [String: Any], let id = bg["id"] as? String {
                        self.businessGroupId = id
                    }
                }
                self.currentStep = nextStep
            }
        }.resume()
    }

    private func submitOnboarding() {
        guard let token = UserDefaults.standard.string(forKey: "userToken"),
              let url = URL(string: "https://manacity.in/api/business/complete-onboarding") else {
            errorMessage = "Please sign in again to submit your business."
            return
        }

        isSubmitting = true
        errorMessage = nil

        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        var body: [String: Any] = [:]
        if let bgId = businessGroupId { body["businessGroupId"] = bgId }
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: req) { data, _, error in
            DispatchQueue.main.async {
                self.isSubmitting = false
                if let error = error {
                    self.errorMessage = "Submission failed: \(error.localizedDescription)"
                    return
                }
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    self.errorMessage = "Invalid response from server."
                    return
                }
                if let errText = json["error"] as? String {
                    self.errorMessage = errText
                    return
                }

                UserDefaults.standard.set(self.businessName, forKey: "userBusinessName")
                if let bg = json["businessGroup"] as? [String: Any] {
                    UserDefaults.standard.set(bg["status"] as? String ?? "PENDING_APPROVAL", forKey: "businessStatus")
                    UserDefaults.standard.set(bg["approvalStatus"] as? String ?? "PENDING_APPROVAL", forKey: "businessApprovalStatus")
                    UserDefaults.standard.set(bg["paymentMode"] as? String ?? "REQUIRED", forKey: "businessPaymentMode")
                }
                let requiresApproval = json["requiresApproval"] as? Bool ?? true
                UserDefaults.standard.set(requiresApproval, forKey: "openBillingAfterOnboarding")
                self.onComplete()
            }
        }.resume()
    }
}

struct CustomFormField: View {
    let label: String
    let placeholder: String
    @Binding var text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(label)
                .font(.system(size: 13, weight: .bold))
                .foregroundColor(.manaTextPrimary)
            TextField(placeholder, text: $text)
                .font(.system(size: 14))
                .foregroundColor(.manaTextPrimary)
                .padding(12)
                .background(Color.manaSurfaceDark)
                .cornerRadius(10)
                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1))
        }
    }
}

struct SummaryRow: View {
    let label: String
    let value: String

    var body: some View {
        HStack {
            Text(label)
                .font(.system(size: 13, weight: .medium))
                .foregroundColor(.manaTextSecondary)
            Spacer()
            Text(value.isEmpty ? "-" : value)
                .font(.system(size: 13, weight: .bold))
                .foregroundColor(.manaTextPrimary)
                .multilineTextAlignment(.trailing)
        }
    }
}
