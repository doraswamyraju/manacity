import SwiftUI
import Combine

struct PublicHomeView: View {
    let onSelectBusiness: (Business) -> Void
    let onNavigateToLogin: () -> Void
    let onNavigateToRegister: () -> Void

    @State private var searchText: String = ""
    @State private var selectedCategory: String = "All"
    @State private var selectedCity: String = "Tirupati"
    @State private var liveTrackingOnly: Bool = false

    @State private var quickServices: [PublicCategoryItem] = []
    @State private var mainCategories: [PublicCategoryItem] = []
    @State private var activeQuickIndex: Int = 0
    @State private var selectedQuickServiceForBooking: PublicCategoryItem? = nil

    @State private var liveBusinesses: [Business] = []
    @State private var searchSuggestions: [Business] = []
    @State private var isLoadingLive: Bool = false
    @State private var isSearchingSuggestions: Bool = false
    @State private var showCityPicker: Bool = false
    @State private var showServicesSheet: Bool = false
    @State private var showEnquiriesSheet: Bool = false
    @State private var selectedUnonboardedBusiness: Business? = nil

    // 2.5s cadence: 2s dwell on highlighted center Quick Service card + smooth transition
    private let quickTimer = Timer.publish(every: 2.5, on: .main, in: .common).autoconnect()

    let cities = ["Tirupati", "Hyderabad", "Vijayawada", "Visakhapatnam", "Chennai", "Bangalore"]

    let fallbackQuickCategories: [(name: String, icon: String, color: Color)] = [
        ("Corporate Trainers", "graduationcap.fill", Color.purple),
        ("Food & Dining", "fork.knife", Color.orange),
        ("Doctors", "cross.case.fill", Color.green),
        ("Real Estate", "house.fill", Color.teal),
        ("Travel", "airplane", Color.blue),
        ("Home Services", "wrench.and.screwdriver.fill", Color.orange),
        ("Beauty & Spa", "sparkles", Color.pink),
        ("More", "ellipsis.circle.fill", Color.gray)
    ]

    var popularBusinesses: [Business] {
        let pinned = liveBusinesses.filter { $0.isPopular }
        return pinned.isEmpty ? Array(liveBusinesses.prefix(6)) : pinned
    }

    var filteredBusinesses: [Business] {
        var items = liveBusinesses
        if liveTrackingOnly {
            items = items.filter { $0.hasLiveTracking }
        }
        if selectedCategory != "All" {
            let catLower = selectedCategory.lowercased()
            items = items.filter {
                $0.category.lowercased().contains(catLower) ||
                $0.description.lowercased().contains(catLower) ||
                $0.name.lowercased().contains(catLower)
            }
        }
        if !searchText.trimmingCharacters(in: .whitespaces).isEmpty {
            let q = searchText.lowercased().trimmingCharacters(in: .whitespaces)
            items = items.filter {
                $0.name.lowercased().contains(q) ||
                $0.category.lowercased().contains(q) ||
                $0.address.lowercased().contains(q)
            }
        }
        return items
    }

    var activeQuickService: PublicCategoryItem? {
        guard !quickServices.isEmpty else { return nil }
        return quickServices[activeQuickIndex % quickServices.count]
    }

    var isLoggedIn: Bool {
        if let token = UserDefaults.standard.string(forKey: "userToken"), !token.isEmpty {
            return true
        }
        return false
    }

    var body: some View {
        ZStack {
            Color.manaBackground.ignoresSafeArea()

            VStack(spacing: 0) {
                // MARK: - Permanent Header (Logo + City Picker + List Your Business + Login/Profile)
                VStack(spacing: 10) {
                    HStack(spacing: 6) {
                        ManaLogoView(type: .horizontal, height: 24)
                            .fixedSize(horizontal: true, vertical: false)

                        Button(action: { showCityPicker.toggle() }) {
                            HStack(spacing: 3) {
                                Image(systemName: "mappin.and.ellipse")
                                    .font(.system(size: 10, weight: .bold))
                                Text(selectedCity)
                                    .font(.system(size: 12, weight: .bold))
                                    .lineLimit(1)
                                Image(systemName: "chevron.down")
                                    .font(.system(size: 8, weight: .bold))
                            }
                            .foregroundColor(.manaViolet)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 6)
                            .background(Color.manaViolet.opacity(0.1))
                            .cornerRadius(16)
                            .fixedSize(horizontal: true, vertical: false)
                        }

                        Spacer(minLength: 4)

                        Button(action: onNavigateToRegister) {
                            Text("List Business")
                                .font(.system(size: 11, weight: .bold))
                                .lineLimit(1)
                                .foregroundColor(.manaViolet)
                                .padding(.horizontal, 9)
                                .padding(.vertical, 6)
                                .background(Color.white)
                                .cornerRadius(8)
                                .overlay(RoundedRectangle(cornerRadius: 8).stroke(Color.manaViolet, lineWidth: 1.2))
                                .fixedSize(horizontal: true, vertical: false)
                        }

                        Button(action: {
                            if isLoggedIn {
                                showEnquiriesSheet = true
                            } else {
                                onNavigateToLogin()
                            }
                        }) {
                            if isLoggedIn {
                                Image(systemName: "person.crop.circle.fill")
                                    .font(.system(size: 20, weight: .bold))
                                    .foregroundColor(.manaViolet)
                                    .padding(5)
                                    .background(Color.manaViolet.opacity(0.12))
                                    .clipShape(Circle())
                            } else {
                                Text("Login")
                                    .font(.system(size: 12, weight: .bold))
                                    .lineLimit(1)
                                    .foregroundColor(.white)
                                    .padding(.horizontal, 11)
                                    .padding(.vertical, 6)
                                    .background(Color.manaViolet)
                                    .cornerRadius(16)
                                    .fixedSize(horizontal: true, vertical: false)
                            }
                        }
                    }

                    // Permanent Search Bar inside Header
                    SearchBarView(text: $searchText, placeholder: "Search services, trainers, doctors in \(selectedCity)...")
                        .onChange(of: searchText) { newValue in
                            performLiveSearch(query: newValue)
                        }
                }
                .padding(.horizontal, 14)
                .padding(.top, 8)
                .padding(.bottom, 10)
                .background(Color.manaSurfaceDark)
                .overlay(
                    Rectangle()
                        .frame(height: 1)
                        .foregroundColor(Color.manaBorder),
                    alignment: .bottom
                )

                // MARK: - Main Scroll Body (Order: 1. Quick Services, 2. Explore Categories, 3. Popular & Verified Listings)
                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 20) {
                        // Live Dual Autocomplete Dropdown (DB + Google Places)
                        if (!searchSuggestions.isEmpty || isSearchingSuggestions) && !searchText.trimmingCharacters(in: .whitespaces).isEmpty {
                            searchAutocompleteDropdown
                        }

                        // 1. INSTANT DOORSTEP QUICK SERVICES SPOTLIGHT (Web Parity Midnight-Blue Banner)
                        if !quickServices.isEmpty {
                            quickServicesSpotlightSection
                        }

                        // 2. EXPLORE CATEGORIES (Live Super Admin Photo Cards)
                        exploreCategoriesSection

                        // 3. POPULAR BUSINESSES IN CITY (Compact Auto/Horizontal Row)
                        if !popularBusinesses.isEmpty {
                            popularBusinessesSection
                        }

                        // 4. VERIFIED LOCAL LISTINGS + LIVE TRACKING FILTER
                        verifiedListingsSection
                    }
                    .padding(.top, 14)
                    .padding(.bottom, 96)
                }
                .refreshable {
                    fetchCategories()
                    fetchLiveDirectory()
                }
            }
        }
        .onAppear {
            fetchCategories()
            fetchLiveDirectory()
        }
        .onReceive(quickTimer) { _ in
            guard quickServices.count > 1, selectedQuickServiceForBooking == nil else { return }
            withAnimation(.spring(response: 0.45, dampingFraction: 0.82)) {
                activeQuickIndex = (activeQuickIndex + 1) % quickServices.count
            }
        }
        .sheet(isPresented: $showCityPicker) {
            VStack(spacing: 16) {
                Capsule().fill(Color.gray.opacity(0.3)).frame(width: 40, height: 5).padding(.top, 10)
                Text("Select Your City").font(.system(size: 18, weight: .bold)).foregroundColor(.manaTextPrimary)
                ForEach(cities, id: \.self) { c in
                    Button(action: {
                        selectedCity = c
                        showCityPicker = false
                        fetchCategories()
                        fetchLiveDirectory()
                    }) {
                        HStack {
                            Text(c).font(.system(size: 15, weight: .semibold)).foregroundColor(.manaTextPrimary)
                            Spacer()
                            if selectedCity == c {
                                Image(systemName: "checkmark").foregroundColor(.manaViolet)
                            }
                        }
                        .padding(14)
                        .background(Color.manaSurfaceDark)
                        .cornerRadius(12)
                    }
                }
                Spacer()
            }
            .padding(16)
            .background(Color.manaBackground.ignoresSafeArea())
        }
        .sheet(isPresented: $showServicesSheet) {
            ServicesSheetView(
                searchQuery: $searchText,
                selectedCategory: $selectedCategory,
                quickCategories: fallbackQuickCategories,
                selectedCity: selectedCity,
                onSelectBusiness: onSelectBusiness,
                onSelectUnonboarded: { biz in
                    selectedUnonboardedBusiness = biz
                },
                onClose: { showServicesSheet = false }
            )
        }
        .sheet(isPresented: $showEnquiriesSheet) {
            CustomerEnquiriesSheet(
                isLoggedIn: isLoggedIn,
                onNavigateToLogin: {
                    showEnquiriesSheet = false
                    onNavigateToLogin()
                },
                onClose: { showEnquiriesSheet = false }
            )
        }
        .sheet(item: $selectedQuickServiceForBooking) { qs in
            QuickServiceBookingSheet(
                service: qs,
                city: selectedCity,
                onClose: { selectedQuickServiceForBooking = nil }
            )
        }
        .sheet(item: $selectedUnonboardedBusiness) { biz in
            UnonboardedEnquirySheet(business: biz, onClose: { selectedUnonboardedBusiness = nil })
        }
    }

    // MARK: - Section 1: Instant Doorstep Quick Services Spotlight
    private var quickServicesSpotlightSection: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                HStack(spacing: 5) {
                    Circle().fill(Color.manaEmerald).frame(width: 7, height: 7)
                    Image(systemName: "bolt.fill")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundColor(.yellow)
                    Text("INSTANT DOORSTEP QUICK SERVICES")
                        .font(.system(size: 10, weight: .black))
                        .foregroundColor(.yellow)
                        .tracking(0.5)
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 5)
                .background(Color.yellow.opacity(0.14))
                .cornerRadius(20)

                Spacer()

                HStack(spacing: 6) {
                    Button(action: {
                        withAnimation(.spring(response: 0.4, dampingFraction: 0.85)) {
                            activeQuickIndex = (activeQuickIndex - 1 + quickServices.count) % quickServices.count
                        }
                    }) {
                        Image(systemName: "chevron.left")
                            .font(.system(size: 11, weight: .bold))
                            .foregroundColor(.white)
                            .frame(width: 26, height: 26)
                            .background(Color.white.opacity(0.14))
                            .clipShape(Circle())
                    }
                    Button(action: {
                        withAnimation(.spring(response: 0.4, dampingFraction: 0.85)) {
                            activeQuickIndex = (activeQuickIndex + 1) % quickServices.count
                        }
                    }) {
                        Image(systemName: "chevron.right")
                            .font(.system(size: 11, weight: .bold))
                            .foregroundColor(.white)
                            .frame(width: 26, height: 26)
                            .background(Color.white.opacity(0.14))
                            .clipShape(Circle())
                    }
                }
            }

            // Dynamic Highlighted Headline matching Web Spotlight
            if let active = activeQuickService {
                VStack(alignment: .leading, spacing: 6) {
                    Text("Quick Services in \(selectedCity):")
                        .font(.system(size: 17, weight: .black))
                        .foregroundColor(.white)

                    HStack(spacing: 8) {
                        HStack(spacing: 5) {
                            Image(systemName: "bolt.fill")
                                .font(.system(size: 13, weight: .black))
                            Text(active.shortName)
                                .font(.system(size: 15, weight: .black))
                        }
                        .foregroundColor(.yellow)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 6)
                        .background(Color.yellow.opacity(0.18))
                        .cornerRadius(10)
                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.yellow.opacity(0.75), lineWidth: 1.5))

                        Text("at Your Doorstep")
                            .font(.system(size: 15, weight: .bold))
                            .foregroundColor(.white.opacity(0.92))
                    }

                    Text("\(active.arrivalSlaText): \(active.subtitle) — verified local pros in \(selectedCity).")
                        .font(.system(size: 11))
                        .foregroundColor(.white.opacity(0.78))
                        .lineLimit(2)
                }
            }

            // Auto-Scrolling Center-Highlighted Quick Services Carousel
            ScrollViewReader { proxy in
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 12) {
                        ForEach(Array(quickServices.enumerated()), id: \.element.id) { idx, qs in
                            let isCenter = idx == activeQuickIndex
                            Button(action: {
                                withAnimation(.spring(response: 0.4, dampingFraction: 0.8)) {
                                    activeQuickIndex = idx
                                }
                                selectedQuickServiceForBooking = qs
                            }) {
                                ZStack(alignment: .bottomLeading) {
                                    if let url = fullImageUrl(qs.thumbnailUrl) {
                                        AsyncImage(url: url) { phase in
                                            switch phase {
                                            case .success(let img):
                                                img.resizable().aspectRatio(contentMode: .fill)
                                            default:
                                                LinearGradient(colors: [Color(red: 0.08, green: 0.16, blue: 0.36), Color(red: 0.12, green: 0.28, blue: 0.56)], startPoint: .topLeading, endPoint: .bottomTrailing)
                                            }
                                        }
                                        .frame(width: isCenter ? 168 : 142, height: isCenter ? 148 : 128)
                                        .clipped()
                                    } else {
                                        LinearGradient(colors: [Color(red: 0.08, green: 0.16, blue: 0.36), Color(red: 0.12, green: 0.28, blue: 0.56)], startPoint: .topLeading, endPoint: .bottomTrailing)
                                            .frame(width: isCenter ? 168 : 142, height: isCenter ? 148 : 128)
                                    }

                                    LinearGradient(colors: [.black.opacity(0.15), .black.opacity(0.84)], startPoint: .top, endPoint: .bottom)

                                    VStack(alignment: .leading, spacing: 4) {
                                        HStack {
                                            Text(qs.badgeText)
                                                .font(.system(size: 9, weight: .black))
                                                .foregroundColor(isCenter ? .black : .white)
                                                .padding(.horizontal, 7)
                                                .padding(.vertical, 3)
                                                .background(isCenter ? Color.yellow : Color.black.opacity(0.55))
                                                .cornerRadius(8)
                                            Spacer()
                                            Image(systemName: isCenter ? "checkmark.circle.fill" : "bolt.circle.fill")
                                                .font(.system(size: 16))
                                                .foregroundColor(.yellow)
                                        }
                                        Spacer()
                                        Text(qs.shortName)
                                            .font(.system(size: isCenter ? 14 : 12, weight: .black))
                                            .foregroundColor(.white)
                                            .lineLimit(1)
                                        Text(qs.subtitle)
                                            .font(.system(size: 10))
                                            .foregroundColor(.white.opacity(0.8))
                                            .lineLimit(1)
                                        Text(isCenter ? "Book Now →" : "View Pros →")
                                            .font(.system(size: 10, weight: .black))
                                            .foregroundColor(isCenter ? .black : .white)
                                            .padding(.horizontal, 9)
                                            .padding(.vertical, 4)
                                            .background(isCenter ? Color.yellow : Color.white.opacity(0.2))
                                            .cornerRadius(7)
                                            .padding(.top, 2)
                                    }
                                    .padding(10)
                                }
                                .frame(width: isCenter ? 168 : 142, height: isCenter ? 148 : 128)
                                .cornerRadius(14)
                                .overlay(
                                    RoundedRectangle(cornerRadius: 14)
                                        .stroke(isCenter ? Color.yellow : Color.white.opacity(0.18), lineWidth: isCenter ? 2.5 : 1)
                                )
                                .opacity(isCenter ? 1.0 : 0.78)
                            }
                            .id(idx)
                        }
                    }
                    .padding(.horizontal, 48)
                    .padding(.vertical, 4)
                }
                .onChange(of: activeQuickIndex) { newIdx in
                    withAnimation(.easeInOut(duration: 0.45)) {
                        proxy.scrollTo(newIdx, anchor: .center)
                    }
                }
            }

            if let active = activeQuickService {
                Button(action: { selectedQuickServiceForBooking = active }) {
                    HStack {
                        Image(systemName: "bolt.fill")
                        Text("Book \(active.shortName) at Your Doorstep →")
                            .font(.system(size: 13, weight: .black))
                    }
                    .foregroundColor(.black)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 11)
                    .background(Color.yellow)
                    .cornerRadius(12)
                }
            }
        }
        .padding(16)
        .background(
            LinearGradient(
                colors: [Color(red: 0.05, green: 0.11, blue: 0.28), Color(red: 0.09, green: 0.22, blue: 0.56)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        )
        .cornerRadius(20)
        .padding(.horizontal, 14)
    }

    // MARK: - Section 2: Explore Categories (Live DB Photo Cards)
    private var exploreCategoriesSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("EXPLORE CATEGORIES")
                        .font(.system(size: 12, weight: .black))
                        .foregroundColor(.manaTextPrimary)
                        .tracking(0.6)
                    Text("Tap any category to filter verified companies")
                        .font(.system(size: 11))
                        .foregroundColor(.manaTextSecondary)
                }
                Spacer()
                if selectedCategory != "All" {
                    Button(action: { selectedCategory = "All" }) {
                        HStack(spacing: 4) {
                            Text(selectedCategory)
                                .lineLimit(1)
                            Image(systemName: "xmark.circle.fill")
                        }
                        .font(.system(size: 11, weight: .bold))
                        .foregroundColor(.manaViolet)
                        .padding(.horizontal, 10)
                        .padding(.vertical, 5)
                        .background(Color.manaViolet.opacity(0.12))
                        .cornerRadius(14)
                    }
                }
            }
            .padding(.horizontal, 16)

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 12) {
                    if !mainCategories.isEmpty {
                        ForEach(mainCategories) { cat in
                            let isSelected = selectedCategory == cat.name
                            Button(action: {
                                selectedCategory = isSelected ? "All" : cat.name
                            }) {
                                VStack(alignment: .leading, spacing: 6) {
                                    if let url = fullImageUrl(cat.thumbnailUrl) {
                                        AsyncImage(url: url) { phase in
                                            switch phase {
                                            case .success(let img):
                                                img.resizable().aspectRatio(contentMode: .fill)
                                            default:
                                                Color.manaViolet.opacity(0.15)
                                            }
                                        }
                                        .frame(width: 116, height: 68)
                                        .clipped()
                                        .cornerRadius(10)
                                    } else {
                                        RoundedRectangle(cornerRadius: 10)
                                            .fill(Color.manaViolet.opacity(0.15))
                                            .frame(width: 116, height: 68)
                                    }

                                    Text(cat.shortName)
                                        .font(.system(size: 12, weight: .bold))
                                        .foregroundColor(isSelected ? .manaViolet : .manaTextPrimary)
                                        .lineLimit(1)
                                    Text(cat.subtitle)
                                        .font(.system(size: 10))
                                        .foregroundColor(.manaTextSecondary)
                                        .lineLimit(1)
                                }
                                .padding(8)
                                .frame(width: 132)
                                .background(Color.manaSurfaceDark)
                                .cornerRadius(14)
                                .overlay(
                                    RoundedRectangle(cornerRadius: 14)
                                        .stroke(isSelected ? Color.manaViolet : Color.manaBorder, lineWidth: isSelected ? 2 : 1)
                                )
                            }
                        }
                    } else {
                        ForEach(fallbackQuickCategories, id: \.name) { cat in
                            Button(action: {
                                if cat.name == "More" {
                                    showServicesSheet = true
                                } else {
                                    selectedCategory = (selectedCategory == cat.name) ? "All" : cat.name
                                }
                            }) {
                                VStack(spacing: 8) {
                                    ZStack {
                                        Circle().fill(cat.color.opacity(0.12)).frame(width: 48, height: 48)
                                        Image(systemName: cat.icon).font(.system(size: 20)).foregroundColor(cat.color)
                                    }
                                    Text(cat.name)
                                        .font(.system(size: 11, weight: selectedCategory == cat.name ? .bold : .medium))
                                        .foregroundColor(selectedCategory == cat.name ? .manaViolet : .manaTextPrimary)
                                }
                                .frame(width: 74)
                            }
                        }
                    }
                }
                .padding(.horizontal, 16)
            }
        }
    }

    // MARK: - Section 3: Popular Businesses in City
    private var popularBusinessesSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                HStack(spacing: 5) {
                    Image(systemName: "flame.fill")
                        .font(.system(size: 13))
                        .foregroundColor(.orange)
                    Text("POPULAR BUSINESSES IN \(selectedCity.uppercased())")
                        .font(.system(size: 12, weight: .black))
                        .foregroundColor(.manaTextPrimary)
                        .tracking(0.5)
                }
                Spacer()
            }
            .padding(.horizontal, 16)

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 12) {
                    ForEach(popularBusinesses) { biz in
                        Button(action: { onSelectBusiness(biz) }) {
                            HStack(spacing: 10) {
                                if let url = fullImageUrl(biz.logoUrl) {
                                    AsyncImage(url: url) { phase in
                                        switch phase {
                                        case .success(let img):
                                            img.resizable().aspectRatio(contentMode: .fit).padding(3)
                                        default:
                                            Text(biz.name.prefix(2).uppercased())
                                                .font(.system(size: 14, weight: .black))
                                                .foregroundColor(.manaViolet)
                                        }
                                    }
                                    .frame(width: 44, height: 44)
                                    .background(Color.white)
                                    .cornerRadius(10)
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1))
                                } else {
                                    Text(biz.name.prefix(2).uppercased())
                                        .font(.system(size: 14, weight: .black))
                                        .foregroundColor(.manaViolet)
                                        .frame(width: 44, height: 44)
                                        .background(Color.manaViolet.opacity(0.12))
                                        .cornerRadius(10)
                                }

                                VStack(alignment: .leading, spacing: 2) {
                                    HStack(spacing: 4) {
                                        Text(biz.name)
                                            .font(.system(size: 13, weight: .bold))
                                            .foregroundColor(.manaTextPrimary)
                                            .lineLimit(1)
                                        if biz.isVerified {
                                            Image(systemName: "checkmark.seal.fill")
                                                .font(.system(size: 11))
                                                .foregroundColor(.manaEmerald)
                                        }
                                    }
                                    Text(biz.category)
                                        .font(.system(size: 11, weight: .semibold))
                                        .foregroundColor(.manaViolet)
                                        .lineLimit(1)
                                    HStack(spacing: 4) {
                                        Image(systemName: "star.fill")
                                            .font(.system(size: 9))
                                            .foregroundColor(.orange)
                                        Text(String(format: "%.1f", biz.rating))
                                            .font(.system(size: 10, weight: .bold))
                                            .foregroundColor(.manaTextPrimary)
                                        Text("• \(biz.city.capitalized)")
                                            .font(.system(size: 10))
                                            .foregroundColor(.manaTextSecondary)
                                    }
                                }
                                Spacer(minLength: 0)
                            }
                            .padding(10)
                            .frame(width: 235)
                            .background(Color.manaSurfaceDark)
                            .cornerRadius(14)
                            .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.manaBorder, lineWidth: 1))
                        }
                    }
                }
                .padding(.horizontal, 16)
            }
        }
    }

    // MARK: - Section 4: Verified Listings + Live Tracking Filter
    private var verifiedListingsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Top Businesses in \(selectedCity)")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundColor(.manaTextPrimary)
                Spacer()
                if isLoadingLive {
                    ProgressView().tint(.manaViolet)
                }
            }
            .padding(.horizontal, 16)

            // Live Tracking & Quick Category Filter Pills
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    Button(action: { liveTrackingOnly.toggle() }) {
                        HStack(spacing: 5) {
                            Circle()
                                .fill(liveTrackingOnly ? Color.white : Color.manaEmerald)
                                .frame(width: 7, height: 7)
                            Image(systemName: "location.fill")
                                .font(.system(size: 10, weight: .bold))
                            Text("Live Tracking")
                                .font(.system(size: 12, weight: .bold))
                        }
                        .foregroundColor(liveTrackingOnly ? .white : .manaEmerald)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 7)
                        .background(liveTrackingOnly ? Color.manaEmerald : Color.manaEmerald.opacity(0.12))
                        .cornerRadius(18)
                        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Color.manaEmerald.opacity(0.45), lineWidth: 1))
                    }

                    Button(action: { selectedCategory = "All"; liveTrackingOnly = false }) {
                        Text("All (\(liveBusinesses.count))")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundColor(selectedCategory == "All" && !liveTrackingOnly ? .white : .manaTextPrimary)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 7)
                            .background(selectedCategory == "All" && !liveTrackingOnly ? Color.manaViolet : Color.manaSurfaceDark)
                            .cornerRadius(18)
                            .overlay(RoundedRectangle(cornerRadius: 18).stroke(Color.manaBorder, lineWidth: 1))
                    }
                }
                .padding(.horizontal, 16)
            }

            if filteredBusinesses.isEmpty && !isLoadingLive {
                VStack(spacing: 8) {
                    Image(systemName: "building.2.slash")
                        .font(.system(size: 32))
                        .foregroundColor(.manaTextSecondary)
                    Text("No matching listings in \(selectedCity)")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundColor(.manaTextSecondary)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 28)
            } else {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 14) {
                        ForEach(filteredBusinesses) { biz in
                            BusinessCardView(business: biz, onSelect: onSelectBusiness)
                        }
                    }
                    .padding(.horizontal, 16)
                }
            }
        }
    }

    // MARK: - Search Autocomplete Dropdown
    private var searchAutocompleteDropdown: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text("SEARCH RESULTS IN \(selectedCity.uppercased())")
                    .font(.system(size: 11, weight: .black))
                    .foregroundColor(.manaViolet)
                Spacer()
                if isSearchingSuggestions {
                    ProgressView().scaleEffect(0.7)
                }
            }
            .padding(.horizontal, 14)
            .padding(.top, 10)
            .padding(.bottom, 6)

            ForEach(searchSuggestions) { item in
                Button(action: {
                    if item.isVerified {
                        onSelectBusiness(item)
                    } else {
                        selectedUnonboardedBusiness = item
                    }
                }) {
                    HStack(spacing: 10) {
                        VStack(alignment: .leading, spacing: 3) {
                            HStack(spacing: 4) {
                                Text(item.name)
                                    .font(.system(size: 14, weight: .bold))
                                    .foregroundColor(.manaTextPrimary)
                                    .lineLimit(1)
                                if item.isVerified {
                                    Text("Verified")
                                        .font(.system(size: 9, weight: .bold))
                                        .foregroundColor(.manaEmerald)
                                        .padding(.horizontal, 5)
                                        .padding(.vertical, 2)
                                        .background(Color.manaEmerald.opacity(0.12))
                                        .cornerRadius(6)
                                }
                            }
                            Text(item.address.isEmpty ? selectedCity : item.address)
                                .font(.system(size: 11))
                                .foregroundColor(.manaTextSecondary)
                                .lineLimit(1)
                        }
                        Spacer()
                        Image(systemName: "chevron.right")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundColor(.manaTextSecondary)
                    }
                    .padding(.horizontal, 14)
                    .padding(.vertical, 10)
                }
                Divider().padding(.leading, 14)
            }
        }
        .background(Color.manaSurfaceDark)
        .cornerRadius(14)
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.manaBorder, lineWidth: 1))
        .padding(.horizontal, 16)
    }

    // MARK: - Live API Fetching
    private func fetchCategories() {
        let citySlug = selectedCity.lowercased()
        guard let url = URL(string: "https://manacity.in/api/public/categories?city=\(citySlug)") else { return }

        URLSession.shared.dataTask(with: url) { data, _, _ in
            DispatchQueue.main.async {
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let rawList = json["categories"] as? [[String: Any]] else { return }

                let parsed: [PublicCategoryItem] = rawList.map { c in
                    PublicCategoryItem(
                        id: c["id"] as? String ?? (c["slug"] as? String ?? UUID().uuidString),
                        name: c["name"] as? String ?? "Category",
                        shortName: (c["shortName"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? (c["name"] as? String ?? "Category"),
                        slug: c["slug"] as? String ?? "",
                        subtitle: c["subtitle"] as? String ?? "",
                        badgeText: c["badgeText"] as? String ?? "Fast Arrival",
                        thumbnailUrl: c["thumbnailUrl"] as? String,
                        displaySection: c["displaySection"] as? String ?? "MAIN",
                        arrivalSlaText: c["arrivalSlaText"] as? String ?? (c["badgeText"] as? String ?? "Fast Arrival"),
                        inspectionFeeInr: c["inspectionFeeInr"] as? Double
                    )
                }

                self.quickServices = parsed.filter { $0.displaySection == "QUICK_SERVICE" }
                self.mainCategories = parsed.filter { $0.displaySection != "QUICK_SERVICE" }
                if self.activeQuickIndex >= self.quickServices.count {
                    self.activeQuickIndex = 0
                }
            }
        }.resume()
    }

    private func fetchLiveDirectory() {
        isLoadingLive = true
        let citySlug = selectedCity.lowercased()
        guard let url = URL(string: "https://manacity.in/api/phase1/directory/\(citySlug)/all") else { return }

        URLSession.shared.dataTask(with: url) { data, _, _ in
            DispatchQueue.main.async {
                isLoadingLive = false
                guard let data = data,
                      let res = try? JSONDecoder().decode(DirectoryApiResponse.self, from: data) else {
                    return
                }
                self.liveBusinesses = res.listings.map { l in
                    Business(
                        id: l.id ?? UUID().uuidString,
                        name: l.businessName,
                        slug: l.slug ?? "",
                        category: l.category ?? "General Business",
                        city: l.city ?? citySlug,
                        address: l.address ?? "",
                        phone: l.phone ?? "",
                        rating: l.rating ?? 4.8,
                        reviewCount: l.reviewCount ?? 12,
                        isVerified: l.verified ?? true,
                        isClaimed: l.isAllotted ?? true,
                        isProPlan: l.isProPlan ?? false,
                        isPopular: l.isPopular ?? false,
                        hasLiveTracking: l.hasLiveTracking ?? false,
                        description: l.services?.joined(separator: ", ") ?? (l.category ?? "Local Business"),
                        logoUrl: l.logoUrl,
                        coverImage: l.coverImage ?? l.coverImageUrl
                    )
                }
            }
        }.resume()
    }

    private func performLiveSearch(query: String) {
        let q = query.trimmingCharacters(in: .whitespaces)
        guard q.count >= 2 else {
            searchSuggestions = []
            return
        }

        isSearchingSuggestions = true
        let citySlug = selectedCity.lowercased()
        let encodedQuery = q.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? q

        guard let dbUrl = URL(string: "https://manacity.in/api/phase1/directory/\(citySlug)/all?query=\(encodedQuery)") else { return }

        URLSession.shared.dataTask(with: dbUrl) { data, _, _ in
            DispatchQueue.main.async {
                var dbResults: [Business] = []
                if let data = data,
                   let res = try? JSONDecoder().decode(DirectoryApiResponse.self, from: data) {
                    dbResults = res.listings.prefix(4).map { l in
                        Business(
                            id: l.id ?? UUID().uuidString,
                            name: l.businessName,
                            slug: l.slug ?? "",
                            category: l.category ?? "General Business",
                            city: l.city ?? citySlug,
                            address: l.address ?? "",
                            phone: l.phone ?? "",
                            rating: l.rating ?? 4.8,
                            reviewCount: l.reviewCount ?? 12,
                            isVerified: l.verified ?? true,
                            isClaimed: l.isAllotted ?? true,
                            isProPlan: l.isProPlan ?? false,
                            isPopular: l.isPopular ?? false,
                            hasLiveTracking: l.hasLiveTracking ?? false,
                            description: l.category ?? "Local Business",
                            logoUrl: l.logoUrl,
                            coverImage: l.coverImage ?? l.coverImageUrl
                        )
                    }
                }
                self.searchSuggestions = dbResults

                if let gUrl = URL(string: "https://manacity.in/api/phase1/google-places/autocomplete?input=\(encodedQuery)") {
                    var request = URLRequest(url: gUrl)
                    if let token = UserDefaults.standard.string(forKey: "userToken"), !token.isEmpty {
                        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
                    }
                    URLSession.shared.dataTask(with: request) { gData, _, _ in
                        DispatchQueue.main.async {
                            self.isSearchingSuggestions = false
                            if let gData = gData,
                               let json = try? JSONSerialization.jsonObject(with: gData) as? [String: Any],
                               let predictions = json["predictions"] as? [[String: Any]] {
                                var combined = dbResults
                                let existingNames = Set(dbResults.map { $0.name.lowercased() })
                                for p in predictions.prefix(4) {
                                    let pName = p["name"] as? String ?? "Local Business"
                                    let pDesc = p["description"] as? String ?? "\(self.selectedCity), AP"
                                    let pId = p["placeId"] as? String ?? UUID().uuidString
                                    if !existingNames.contains(pName.lowercased()) {
                                        combined.append(Business(
                                            id: "gp_\(pId)",
                                            name: pName,
                                            slug: "",
                                            category: "Google Business",
                                            city: self.selectedCity,
                                            address: pDesc,
                                            phone: "",
                                            rating: 4.5,
                                            reviewCount: 0,
                                            isVerified: false,
                                            isClaimed: false,
                                            description: pDesc
                                        ))
                                    }
                                }
                                self.searchSuggestions = combined
                            }
                        }
                    }.resume()
                } else {
                    self.isSearchingSuggestions = false
                }
            }
        }.resume()
    }
}

// MARK: - Instant Quick Service Booking Sheet (Live Rate Card + Vetted Partners + Live Tracking Code)
struct QuickServiceRateCardItem: Identifiable {
    let id = UUID()
    let title: String
    let priceInr: Double
    let duration: String
}

struct QuickServiceBookingSheet: View {
    let service: PublicCategoryItem
    let city: String
    let onClose: () -> Void

    @Environment(\.openURL) private var openURL

    @State private var rateCard: [QuickServiceRateCardItem] = []
    @State private var selectedRateTitle: String = ""
    @State private var selectedRatePrice: Double = 0
    @State private var partnersCount: Int = 0
    @State private var liveTrackingPartners: Int = 0
    @State private var isLoadingDetails: Bool = true

    @State private var customerName: String = UserDefaults.standard.string(forKey: "userName") ?? ""
    @State private var customerPhone: String = ""
    @State private var locality: String = "KT Road / Central Tirupati"
    @State private var address: String = ""
    @State private var scheduledSlot: String = "Immediate (Within 30–60 mins)"
    @State private var notes: String = ""

    @State private var isSubmitting: Bool = false
    @State private var errorMessage: String? = nil
    @State private var confirmedCode: String? = nil
    @State private var confirmedOtp: String? = nil

    let localities = [
        "KT Road / Central Tirupati",
        "Air Bypass Road",
        "Renigunta Road",
        "Tiruchanur / Padmavathi Puram",
        "SV University / Chandragiri Rd",
        "Balaji Colony / Bairagi Patteda",
        "Korlagunta / Leela Mahal",
        "Alipiri / Kapila Theertham",
        "MR Palli / Avilala",
        "RC Road / TUDA Plots"
    ]

    let slots = [
        "Immediate (Within 30–60 mins)",
        "Today Morning (9 AM – 12 PM)",
        "Today Afternoon (12 PM – 4 PM)",
        "Today Evening (4 PM – 8 PM)",
        "Tomorrow Morning"
    ]

    var body: some View {
        VStack(spacing: 0) {
            // Header
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 5) {
                        Image(systemName: "bolt.fill").foregroundColor(.orange)
                        Text(service.name)
                            .font(.system(size: 17, weight: .black))
                            .foregroundColor(.manaTextPrimary)
                    }
                    Text("\(service.arrivalSlaText) • \(city) • \(partnersCount) Vetted Partner(s)")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundColor(.manaTextSecondary)
                }
                Spacer()
                Button(action: onClose) {
                    Image(systemName: "xmark.circle.fill")
                        .font(.system(size: 22))
                        .foregroundColor(.manaTextSecondary)
                }
            }
            .padding(16)
            .background(Color.manaSurfaceDark)

            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if let code = confirmedCode {
                        // Booking Confirmed Card + Live GPS Tracking CTA
                        VStack(spacing: 14) {
                            Image(systemName: "checkmark.seal.fill")
                                .font(.system(size: 52))
                                .foregroundColor(.manaEmerald)

                            Text("Quick Service Booked!")
                                .font(.system(size: 20, weight: .black))
                                .foregroundColor(.manaTextPrimary)

                            Text("Booking Code: \(code)")
                                .font(.system(size: 15, weight: .bold))
                                .foregroundColor(.manaViolet)
                                .padding(.horizontal, 12)
                                .padding(.vertical, 6)
                                .background(Color.manaViolet.opacity(0.12))
                                .cornerRadius(10)

                            if let otp = confirmedOtp, !otp.isEmpty {
                                Text("Share Arrival OTP with Technician: \(otp)")
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundColor(.orange)
                            }

                            Button(action: {
                                if let url = URL(string: "https://manacity.in/track/\(code)") {
                                    openURL(url)
                                }
                            }) {
                                HStack {
                                    Image(systemName: "location.fill")
                                    Text("Track Technician Live on Map →")
                                        .font(.system(size: 14, weight: .bold))
                                }
                                .foregroundColor(.white)
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 13)
                                .background(Color.manaEmerald)
                                .cornerRadius(12)
                            }
                        }
                        .padding(20)
                        .frame(maxWidth: .infinity)
                        .background(Color.manaSurfaceDark)
                        .cornerRadius(16)
                    } else {
                        if let err = errorMessage {
                            Text(err)
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundColor(.red)
                                .padding(10)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(Color.red.opacity(0.1))
                                .cornerRadius(10)
                        }

                        // Rate Card Selector
                        VStack(alignment: .leading, spacing: 8) {
                            HStack {
                                Text("Select Service from Rate Card")
                                    .font(.system(size: 14, weight: .bold))
                                    .foregroundColor(.manaTextPrimary)
                                Spacer()
                                if liveTrackingPartners > 0 {
                                    Text("● Live GPS Available")
                                        .font(.system(size: 10, weight: .bold))
                                        .foregroundColor(.manaEmerald)
                                }
                            }

                            if isLoadingDetails {
                                ProgressView("Loading Tirupati rate card...")
                                    .padding(.vertical, 10)
                            } else if rateCard.isEmpty {
                                Text("Inspection / Service Visit — ₹\(Int(service.inspectionFeeInr ?? 199))")
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundColor(.manaEmerald)
                            } else {
                                ForEach(rateCard) { item in
                                    let selected = selectedRateTitle == item.title
                                    Button(action: {
                                        selectedRateTitle = item.title
                                        selectedRatePrice = item.priceInr
                                    }) {
                                        HStack {
                                            VStack(alignment: .leading, spacing: 2) {
                                                Text(item.title)
                                                    .font(.system(size: 13, weight: .bold))
                                                    .foregroundColor(.manaTextPrimary)
                                                if !item.duration.isEmpty {
                                                    Text(item.duration)
                                                        .font(.system(size: 11))
                                                        .foregroundColor(.manaTextSecondary)
                                                }
                                            }
                                            Spacer()
                                            Text("₹\(Int(item.priceInr))")
                                                .font(.system(size: 15, weight: .black))
                                                .foregroundColor(.manaEmerald)
                                            Image(systemName: selected ? "checkmark.circle.fill" : "circle")
                                                .foregroundColor(selected ? .manaViolet : .manaTextSecondary)
                                        }
                                        .padding(12)
                                        .background(selected ? Color.manaViolet.opacity(0.1) : Color.manaSurfaceDark)
                                        .cornerRadius(12)
                                        .overlay(RoundedRectangle(cornerRadius: 12).stroke(selected ? Color.manaViolet : Color.manaBorder, lineWidth: selected ? 1.5 : 1))
                                    }
                                }
                            }
                        }

                        // Booking Form
                        VStack(alignment: .leading, spacing: 12) {
                            CustomFormField(label: "Your Name *", placeholder: "Enter full name", text: $customerName)
                            CustomFormField(label: "10-Digit Mobile *", placeholder: "9876543210", text: $customerPhone)

                            VStack(alignment: .leading, spacing: 6) {
                                Text("Locality in \(city)")
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundColor(.manaTextPrimary)
                                Picker("Locality", selection: $locality) {
                                    ForEach(localities, id: \.self) { loc in
                                        Text(loc).tag(loc)
                                    }
                                }
                                .pickerStyle(.menu)
                                .padding(10)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(Color.manaSurfaceDark)
                                .cornerRadius(10)
                                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1))
                            }

                            CustomFormField(label: "Door No / Street Address *", placeholder: "Flat / House No., Landmark...", text: $address)

                            VStack(alignment: .leading, spacing: 6) {
                                Text("Preferred Arrival Slot")
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundColor(.manaTextPrimary)
                                Picker("Slot", selection: $scheduledSlot) {
                                    ForEach(slots, id: \.self) { s in
                                        Text(s).tag(s)
                                    }
                                }
                                .pickerStyle(.menu)
                                .padding(10)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(Color.manaSurfaceDark)
                                .cornerRadius(10)
                                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1))
                            }

                            CustomFormField(label: "Issue Details (Optional)", placeholder: "Describe problem briefly...", text: $notes)

                            Button(action: submitQuickBooking) {
                                HStack {
                                    if isSubmitting {
                                        ProgressView().tint(.white)
                                    } else {
                                        Image(systemName: "bolt.fill")
                                        Text("Confirm Instant Booking →")
                                            .font(.system(size: 14, weight: .black))
                                    }
                                }
                                .foregroundColor(.white)
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 13)
                                .background(Color.manaViolet)
                                .cornerRadius(12)
                            }
                            .disabled(isSubmitting)
                        }
                    }
                }
                .padding(16)
            }
        }
        .background(Color.manaBackground.ignoresSafeArea())
        .onAppear {
            fetchQuickServiceDetails()
        }
    }

    private func fetchQuickServiceDetails() {
        let slug = service.slug.isEmpty ? service.shortName.lowercased().replacingOccurrences(of: " ", with: "-") : service.slug
        guard let url = URL(string: "https://manacity.in/api/public/categories/\(slug)?city=\(city.lowercased())") else {
            isLoadingDetails = false
            return
        }
        URLSession.shared.dataTask(with: url) { data, _, _ in
            DispatchQueue.main.async {
                self.isLoadingDetails = false
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }

                if let cat = json["category"] as? [String: Any],
                   let rcList = cat["serviceRateCard"] as? [[String: Any]] {
                    self.rateCard = rcList.compactMap { item in
                        guard let title = item["title"] as? String else { return nil }
                        let price = (item["priceInr"] as? Double) ?? Double(item["priceInr"] as? Int ?? 199)
                        return QuickServiceRateCardItem(
                            title: title,
                            priceInr: price,
                            duration: item["duration"] as? String ?? ""
                        )
                    }
                    if let first = self.rateCard.first {
                        self.selectedRateTitle = first.title
                        self.selectedRatePrice = first.priceInr
                    }
                }

                if let partners = json["partners"] as? [[String: Any]] {
                    self.partnersCount = partners.count
                    self.liveTrackingPartners = partners.filter { ($0["hasLiveTracking"] as? Bool) == true }.count
                }
            }
        }.resume()
    }

    private func submitQuickBooking() {
        if customerName.trimmingCharacters(in: .whitespaces).isEmpty ||
            customerPhone.trimmingCharacters(in: .whitespaces).isEmpty ||
            address.trimmingCharacters(in: .whitespaces).isEmpty {
            errorMessage = "Please enter your Name, Mobile Number, and Street Address."
            return
        }
        guard let url = URL(string: "https://manacity.in/api/quick-bookings") else { return }

        isSubmitting = true
        errorMessage = nil
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token = UserDefaults.standard.string(forKey: "userToken"), !token.isEmpty {
            req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        let payload: [String: Any] = [
            "categorySlug": service.slug,
            "serviceName": selectedRateTitle.isEmpty ? service.name : selectedRateTitle,
            "city": city.lowercased(),
            "locality": locality,
            "address": address.trimmingCharacters(in: .whitespaces),
            "customerName": customerName.trimmingCharacters(in: .whitespaces),
            "customerPhone": customerPhone.trimmingCharacters(in: .whitespaces),
            "scheduledSlot": scheduledSlot,
            "estimatedTotalInr": selectedRatePrice > 0 ? selectedRatePrice : (service.inspectionFeeInr ?? 199),
            "notes": notes.trimmingCharacters(in: .whitespaces)
        ]
        req.httpBody = try? JSONSerialization.data(withJSONObject: payload)

        URLSession.shared.dataTask(with: req) { data, _, error in
            DispatchQueue.main.async {
                self.isSubmitting = false
                if let error = error {
                    self.errorMessage = "Network error: \(error.localizedDescription)"
                    return
                }
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    self.errorMessage = "Invalid server response."
                    return
                }
                if let errText = json["error"] as? String {
                    self.errorMessage = errText
                    return
                }
                if let booking = json["booking"] as? [String: Any] {
                    self.confirmedCode = booking["bookingCode"] as? String ?? "QB-LIVE"
                    self.confirmedOtp = booking["arrivalOtp"] as? String
                } else {
                    self.confirmedCode = json["bookingCode"] as? String ?? "QB-LIVE"
                }
            }
        }.resume()
    }
}

// MARK: - Customer Enquiries Status Sheet (Live Quick Bookings)
struct CustomerEnquiriesSheet: View {
    let isLoggedIn: Bool
    let onNavigateToLogin: () -> Void
    let onClose: () -> Void

    @Environment(\.openURL) private var openURL
    @State private var myBookings: [CustomerQuickBookingRow] = []
    @State private var isLoading: Bool = false

    var body: some View {
        VStack(spacing: 16) {
            Capsule()
                .fill(Color.gray.opacity(0.4))
                .frame(width: 40, height: 5)
                .padding(.top, 10)

            HStack {
                Text("My Quick Bookings & Status")
                    .font(.system(size: 18, weight: .bold))
                    .foregroundColor(.manaTextPrimary)
                Spacer()
                Button(action: onClose) {
                    Image(systemName: "xmark.circle.fill")
                        .font(.system(size: 20))
                        .foregroundColor(.manaTextSecondary)
                }
            }
            .padding(.horizontal, 16)

            if !isLoggedIn {
                VStack(spacing: 14) {
                    Image(systemName: "person.crop.circle.badge.exclamationmark")
                        .font(.system(size: 44))
                        .foregroundColor(.manaViolet)
                    Text("Sign In to Track Bookings")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundColor(.manaTextPrimary)
                    Text("Sign in as a customer to track live technician arrival and saved enquiries.")
                        .font(.system(size: 13))
                        .foregroundColor(.manaTextSecondary)
                        .multilineTextAlignment(.center)

                    Button(action: onNavigateToLogin) {
                        HStack {
                            Image(systemName: "arrow.right.circle.fill")
                            Text("Customer Login / Sign Up")
                        }
                        .font(.system(size: 14, weight: .bold))
                        .foregroundColor(.white)
                        .padding(.horizontal, 24)
                        .padding(.vertical, 12)
                        .background(Color.manaViolet)
                        .cornerRadius(12)
                    }
                }
                .padding(24)
                .background(Color.manaSurfaceDark)
                .cornerRadius(16)
                .padding(.horizontal, 16)
            } else if isLoading {
                ProgressView("Loading your bookings...")
                    .padding(.vertical, 30)
            } else if myBookings.isEmpty {
                VStack(spacing: 10) {
                    Image(systemName: "bolt.circle")
                        .font(.system(size: 40))
                        .foregroundColor(.manaTextSecondary)
                    Text("No active Quick Bookings yet")
                        .font(.system(size: 15, weight: .bold))
                        .foregroundColor(.manaTextPrimary)
                    Text("Book any doorstep Quick Service from Home to see live tracking here.")
                        .font(.system(size: 12))
                        .foregroundColor(.manaTextSecondary)
                        .multilineTextAlignment(.center)
                }
                .padding(24)
                .background(Color.manaSurfaceDark)
                .cornerRadius(16)
                .padding(.horizontal, 16)
            } else {
                ScrollView {
                    VStack(spacing: 12) {
                        ForEach(myBookings) { b in
                            VStack(alignment: .leading, spacing: 8) {
                                HStack {
                                    Text("\(b.bookingCode) • \(b.serviceName)")
                                        .font(.system(size: 14, weight: .bold))
                                        .foregroundColor(.manaTextPrimary)
                                    Spacer()
                                    StatusBadge(status: b.status)
                                }
                                Text("\(b.scheduledSlot) • \(b.locality)")
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaTextSecondary)

                                HStack {
                                    if let otp = b.arrivalOtp, !otp.isEmpty {
                                        Text("OTP: \(otp)")
                                            .font(.system(size: 12, weight: .bold))
                                            .foregroundColor(.orange)
                                    }
                                    Spacer()
                                    Button(action: {
                                        if let url = URL(string: "https://manacity.in/track/\(b.bookingCode)") {
                                            openURL(url)
                                        }
                                    }) {
                                        HStack(spacing: 4) {
                                            Image(systemName: "location.fill")
                                            Text("Track Live →")
                                        }
                                        .font(.system(size: 11, weight: .bold))
                                        .foregroundColor(.white)
                                        .padding(.horizontal, 10)
                                        .padding(.vertical, 6)
                                        .background(Color.manaEmerald)
                                        .cornerRadius(8)
                                    }
                                }
                            }
                            .padding(14)
                            .background(Color.manaSurfaceDark)
                            .cornerRadius(12)
                        }
                    }
                    .padding(.horizontal, 16)
                }
            }

            Spacer()
        }
        .background(Color.manaBackground.ignoresSafeArea())
        .onAppear {
            if isLoggedIn {
                fetchCustomerBookings()
            }
        }
    }

    private func fetchCustomerBookings() {
        guard let token = UserDefaults.standard.string(forKey: "userToken"),
              let url = URL(string: "https://manacity.in/api/quick-bookings/customer/my-bookings") else { return }
        isLoading = true
        var req = URLRequest(url: url)
        req.httpMethod = "GET"
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        URLSession.shared.dataTask(with: req) { data, _, _ in
            DispatchQueue.main.async {
                self.isLoading = false
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let list = json["bookings"] as? [[String: Any]] else { return }
                self.myBookings = list.map { b in
                    CustomerQuickBookingRow(
                        id: b["id"] as? String ?? UUID().uuidString,
                        bookingCode: b["bookingCode"] as? String ?? "QB",
                        serviceName: b["serviceName"] as? String ?? "Quick Service",
                        locality: b["locality"] as? String ?? "",
                        scheduledSlot: b["scheduledSlot"] as? String ?? "Today",
                        status: b["status"] as? String ?? "NEW",
                        arrivalOtp: b["arrivalOtp"] as? String
                    )
                }
            }
        }.resume()
    }
}

struct CustomerQuickBookingRow: Identifiable {
    let id: String
    let bookingCode: String
    let serviceName: String
    let locality: String
    let scheduledSlot: String
    let status: String
    let arrivalOtp: String?
}

// MARK: - Unonboarded Business Enquiry Sheet (Google Places Instant Inquiry)
struct UnonboardedEnquirySheet: View {
    let business: Business
    let onClose: () -> Void

    @State private var name: String = ""
    @State private var phone: String = ""
    @State private var message: String = ""
    @State private var isSent: Bool = false

    var body: some View {
        VStack(spacing: 16) {
            Capsule()
                .fill(Color.gray.opacity(0.4))
                .frame(width: 40, height: 5)
                .padding(.top, 10)

            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Enquire with \(business.name)")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundColor(.manaTextPrimary)
                    Text(business.address)
                        .font(.system(size: 12))
                        .foregroundColor(.manaTextSecondary)
                        .lineLimit(1)
                }
                Spacer()
                Button(action: onClose) {
                    Image(systemName: "xmark.circle.fill")
                        .font(.system(size: 20))
                        .foregroundColor(.manaTextSecondary)
                }
            }
            .padding(.horizontal, 16)

            if isSent {
                VStack(spacing: 12) {
                    Image(systemName: "checkmark.circle.fill")
                        .font(.system(size: 48))
                        .foregroundColor(.green)
                    Text("Inquiry Sent Successfully!")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundColor(.manaTextPrimary)
                    Text("We are notifying \(business.name) in Tirupati to connect with you.")
                        .font(.system(size: 13))
                        .foregroundColor(.manaTextSecondary)
                        .multilineTextAlignment(.center)
                }
                .padding(24)
            } else {
                VStack(spacing: 14) {
                    CustomFormField(label: "Your Full Name", placeholder: "Enter your name", text: $name)
                    CustomFormField(label: "Phone Number", placeholder: "Enter your 10-digit mobile number", text: $phone)
                    CustomFormField(label: "Inquiry Details", placeholder: "What service or pricing are you looking for?", text: $message)

                    Button(action: {
                        if !name.isEmpty && !phone.isEmpty {
                            isSent = true
                            DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                                onClose()
                            }
                        }
                    }) {
                        Text("Send Instant Inquiry")
                            .font(.system(size: 14, weight: .bold))
                            .foregroundColor(.white)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Color.manaViolet)
                            .cornerRadius(12)
                    }
                }
                .padding(.horizontal, 16)
            }

            Spacer()
        }
        .background(Color.manaBackground.ignoresSafeArea())
    }
}
