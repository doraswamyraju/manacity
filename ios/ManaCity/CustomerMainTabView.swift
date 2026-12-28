import SwiftUI

struct CustomerMainTabView: View {
    let onSelectBusiness: (Business) -> Void
    let onNavigateToLogin: () -> Void
    let onNavigateToBusinessLogin: () -> Void
    let onNavigateToRegister: () -> Void
    let onLogout: () -> Void

    @State private var selectedTab: Int = 0

    init(
        onSelectBusiness: @escaping (Business) -> Void,
        onNavigateToLogin: @escaping () -> Void,
        onNavigateToBusinessLogin: @escaping () -> Void = {},
        onNavigateToRegister: @escaping () -> Void,
        onLogout: @escaping () -> Void
    ) {
        self.onSelectBusiness = onSelectBusiness
        self.onNavigateToLogin = onNavigateToLogin
        self.onNavigateToBusinessLogin = onNavigateToBusinessLogin
        self.onNavigateToRegister = onNavigateToRegister
        self.onLogout = onLogout

        // Clean light-mode native iOS TabBar appearance
        let appearance = UITabBarAppearance()
        appearance.configureWithOpaqueBackground()
        appearance.backgroundColor = UIColor.white
        appearance.shadowColor = UIColor(red: 226/255, green: 232/255, blue: 240/255, alpha: 1)
        UITabBar.appearance().standardAppearance = appearance
        UITabBar.appearance().scrollEdgeAppearance = appearance
    }

    var body: some View {
        TabView(selection: $selectedTab) {
            // Tab 1: Home
            PublicHomeView(
                onSelectBusiness: onSelectBusiness,
                onNavigateToLogin: onNavigateToLogin,
                onNavigateToRegister: onNavigateToRegister
            )
            .tabItem {
                Label("Home", systemImage: "house.fill")
            }
            .tag(0)

            // Tab 2: Quick Services (All 16 Instant Doorstep Services)
            CustomerQuickServicesTabView()
                .tabItem {
                    Label("Quick Services", systemImage: "bolt.fill")
                }
                .tag(1)

            // Tab 3: Bookings & Live GPS Tracking
            CustomerBookingsTabView(onNavigateToLogin: onNavigateToLogin)
                .tabItem {
                    Label("Bookings", systemImage: "mappin.and.ellipse")
                }
                .tag(2)

            // Tab 4: Customer Account & Shortcuts
            CustomerDashboardView(
                onNavigateToLogin: onNavigateToLogin,
                onNavigateToBusinessLogin: onNavigateToBusinessLogin,
                onNavigateToRegister: onNavigateToRegister,
                onLogout: onLogout
            )
            .tabItem {
                Label("Account", systemImage: "person.crop.circle")
            }
            .tag(3)
        }
        .tint(.manaViolet)
        .preferredColorScheme(.light)
    }
}

// MARK: - Tab 2: Dedicated Quick Services Grid (Instant Doorstep Booking)
struct CustomerQuickServicesTabView: View {
    @State private var services: [PublicCategoryItem] = []
    @State private var searchQuery: String = ""
    @State private var isLoading: Bool = true
    @State private var selectedService: PublicCategoryItem? = nil
    let city: String = "Tirupati"

    var filteredServices: [PublicCategoryItem] {
        let q = searchQuery.trimmingCharacters(in: .whitespaces).lowercased()
        if q.isEmpty { return services }
        return services.filter {
            $0.name.lowercased().contains(q) ||
            $0.shortName.lowercased().contains(q) ||
            $0.subtitle.lowercased().contains(q)
        }
    }

    var body: some View {
        ZStack {
            Color.manaBackground.ignoresSafeArea()

            VStack(spacing: 0) {
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            HStack(spacing: 5) {
                                Image(systemName: "bolt.fill")
                                    .foregroundColor(.orange)
                                Text("Quick Services in \(city)")
                                    .font(.system(size: 19, weight: .black))
                                    .foregroundColor(.manaTextPrimary)
                            }
                            Text("Verified doorstep pros with upfront Tirupati rate cards")
                                .font(.system(size: 12))
                                .foregroundColor(.manaTextSecondary)
                        }
                        Spacer()
                    }

                    SearchBarView(text: $searchQuery, placeholder: "Search AC repair, plumber, electrician, shifting...")
                }
                .padding(.horizontal, 16)
                .padding(.top, 10)
                .padding(.bottom, 12)
                .background(Color.manaSurfaceDark)
                .overlay(Rectangle().frame(height: 1).foregroundColor(Color.manaBorder), alignment: .bottom)

                ScrollView(showsIndicators: false) {
                    if isLoading {
                        ProgressView("Loading doorstep services...")
                            .padding(.vertical, 40)
                    } else if filteredServices.isEmpty {
                        VStack(spacing: 8) {
                            Image(systemName: "bolt.slash")
                                .font(.system(size: 34))
                                .foregroundColor(.manaTextSecondary)
                            Text("No matching Quick Services found")
                                .font(.system(size: 14, weight: .bold))
                                .foregroundColor(.manaTextSecondary)
                        }
                        .padding(.vertical, 40)
                    } else {
                        LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
                            ForEach(filteredServices) { qs in
                                Button(action: { selectedService = qs }) {
                                    VStack(alignment: .leading, spacing: 8) {
                                        ZStack(alignment: .topLeading) {
                                            if let url = fullImageUrl(qs.thumbnailUrl) {
                                                AsyncImage(url: url) { phase in
                                                    switch phase {
                                                    case .success(let img):
                                                        img.resizable().aspectRatio(contentMode: .fill)
                                                    default:
                                                        Color.manaViolet.opacity(0.14)
                                                    }
                                                }
                                                .frame(height: 92)
                                                .frame(maxWidth: .infinity)
                                                .clipped()
                                                .cornerRadius(10)
                                            } else {
                                                RoundedRectangle(cornerRadius: 10)
                                                    .fill(Color.manaViolet.opacity(0.14))
                                                    .frame(height: 92)
                                            }

                                            Text(qs.badgeText)
                                                .font(.system(size: 9, weight: .black))
                                                .foregroundColor(.black)
                                                .padding(.horizontal, 7)
                                                .padding(.vertical, 3)
                                                .background(Color.yellow)
                                                .cornerRadius(8)
                                                .padding(6)
                                        }

                                        Text(qs.shortName)
                                            .font(.system(size: 13, weight: .bold))
                                            .foregroundColor(.manaTextPrimary)
                                            .lineLimit(1)

                                        Text(qs.subtitle)
                                            .font(.system(size: 11))
                                            .foregroundColor(.manaTextSecondary)
                                            .lineLimit(1)

                                        HStack {
                                            Text("Book Now →")
                                                .font(.system(size: 11, weight: .bold))
                                                .foregroundColor(.manaViolet)
                                            Spacer()
                                            if let fee = qs.inspectionFeeInr, fee > 0 {
                                                Text("₹\(Int(fee))")
                                                    .font(.system(size: 11, weight: .black))
                                                    .foregroundColor(.manaEmerald)
                                            }
                                        }
                                    }
                                    .padding(10)
                                    .background(Color.manaSurfaceDark)
                                    .cornerRadius(14)
                                    .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.manaBorder, lineWidth: 1))
                                }
                            }
                        }
                        .padding(16)
                        .padding(.bottom, 80)
                    }
                }
                .refreshable { fetchQuickServices() }
            }
        }
        .onAppear { fetchQuickServices() }
        .sheet(item: $selectedService) { qs in
            QuickServiceBookingSheet(service: qs, city: city, onClose: { selectedService = nil })
                .preferredColorScheme(.light)
        }
    }

    private func fetchQuickServices() {
        guard let url = URL(string: "https://manacity.in/api/public/categories?section=QUICK_SERVICE&city=\(city.lowercased())") else {
            isLoading = false
            return
        }
        isLoading = services.isEmpty
        URLSession.shared.dataTask(with: url) { data, _, _ in
            DispatchQueue.main.async {
                self.isLoading = false
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let rawList = json["categories"] as? [[String: Any]] else { return }

                self.services = rawList.map { c in
                    PublicCategoryItem(
                        id: c["id"] as? String ?? (c["slug"] as? String ?? UUID().uuidString),
                        name: c["name"] as? String ?? "Quick Service",
                        shortName: (c["shortName"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? (c["name"] as? String ?? "Service"),
                        slug: c["slug"] as? String ?? "",
                        subtitle: c["subtitle"] as? String ?? "",
                        badgeText: c["badgeText"] as? String ?? "Fast Arrival",
                        thumbnailUrl: c["thumbnailUrl"] as? String,
                        displaySection: c["displaySection"] as? String ?? "QUICK_SERVICE",
                        arrivalSlaText: c["arrivalSlaText"] as? String ?? (c["badgeText"] as? String ?? "Fast Arrival"),
                        inspectionFeeInr: c["inspectionFeeInr"] as? Double
                    )
                }
            }
        }.resume()
    }
}

// MARK: - Tab 3: Customer Bookings & Live GPS Tracking
struct CustomerBookingsTabView: View {
    let onNavigateToLogin: () -> Void
    @Environment(\.openURL) private var openURL

    @State private var myBookings: [CustomerQuickBookingRow] = []
    @State private var isLoading: Bool = false

    private var isLoggedIn: Bool {
        if let token = UserDefaults.standard.string(forKey: "userToken"), !token.isEmpty {
            return true
        }
        return false
    }

    var body: some View {
        ZStack {
            Color.manaBackground.ignoresSafeArea()

            VStack(spacing: 0) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("My Bookings & Live Track")
                            .font(.system(size: 19, weight: .black))
                            .foregroundColor(.manaTextPrimary)
                        Text("Track doorstep technicians in real time")
                            .font(.system(size: 12))
                            .foregroundColor(.manaTextSecondary)
                    }
                    Spacer()
                    if isLoggedIn {
                        Button(action: fetchCustomerBookings) {
                            Image(systemName: "arrow.clockwise")
                                .font(.system(size: 14, weight: .bold))
                                .foregroundColor(.manaViolet)
                                .padding(8)
                                .background(Color.manaViolet.opacity(0.12))
                                .clipShape(Circle())
                        }
                    }
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 12)
                .background(Color.manaSurfaceDark)
                .overlay(Rectangle().frame(height: 1).foregroundColor(Color.manaBorder), alignment: .bottom)

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 12) {
                        if !isLoggedIn {
                            VStack(spacing: 14) {
                                Image(systemName: "mappin.and.ellipse.circle.fill")
                                    .font(.system(size: 46))
                                    .foregroundColor(.manaViolet)
                                Text("Sign In to Track Your Bookings")
                                    .font(.system(size: 17, weight: .bold))
                                    .foregroundColor(.manaTextPrimary)
                                Text("Log in as a customer to see your instant doorstep bookings, Arrival OTPs, and live GPS technician tracking.")
                                    .font(.system(size: 13))
                                    .foregroundColor(.manaTextSecondary)
                                    .multilineTextAlignment(.center)

                                Button(action: onNavigateToLogin) {
                                    Text("Customer Login / Sign Up")
                                        .font(.system(size: 14, weight: .bold))
                                        .foregroundColor(.white)
                                        .padding(.horizontal, 24)
                                        .padding(.vertical, 12)
                                        .background(Color.manaViolet)
                                        .cornerRadius(12)
                                }
                            }
                            .padding(24)
                            .frame(maxWidth: .infinity)
                            .background(Color.manaSurfaceDark)
                            .cornerRadius(16)
                            .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.manaBorder, lineWidth: 1))
                        } else if isLoading {
                            ProgressView("Loading your bookings...")
                                .padding(.vertical, 40)
                        } else if myBookings.isEmpty {
                            VStack(spacing: 10) {
                                Image(systemName: "bolt.circle")
                                    .font(.system(size: 42))
                                    .foregroundColor(.manaTextSecondary)
                                Text("No Quick Service bookings yet")
                                    .font(.system(size: 16, weight: .bold))
                                    .foregroundColor(.manaTextPrimary)
                                Text("Tap the Quick Services tab to book AC Repair, Plumber, Electrician, Packers & Movers, and more.")
                                    .font(.system(size: 13))
                                    .foregroundColor(.manaTextSecondary)
                                    .multilineTextAlignment(.center)
                            }
                            .padding(24)
                            .frame(maxWidth: .infinity)
                            .background(Color.manaSurfaceDark)
                            .cornerRadius(16)
                            .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.manaBorder, lineWidth: 1))
                        } else {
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
                                            Text("Arrival OTP: \(otp)")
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
                                            .font(.system(size: 12, weight: .bold))
                                            .foregroundColor(.white)
                                            .padding(.horizontal, 12)
                                            .padding(.vertical, 7)
                                            .background(Color.manaEmerald)
                                            .cornerRadius(8)
                                        }
                                    }
                                }
                                .padding(14)
                                .background(Color.manaSurfaceDark)
                                .cornerRadius(14)
                                .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.manaBorder, lineWidth: 1))
                            }
                        }
                    }
                    .padding(16)
                    .padding(.bottom, 80)
                }
                .refreshable {
                    if isLoggedIn { fetchCustomerBookings() }
                }
            }
        }
        .onAppear {
            if isLoggedIn { fetchCustomerBookings() }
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
