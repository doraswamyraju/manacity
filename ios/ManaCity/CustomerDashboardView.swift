import SwiftUI

struct CustomerDashboardView: View {
    let onLogout: () -> Void
    @Environment(\.openURL) private var openURL

    @State private var selectedTab = 0
    @State private var showProfileSheet = false
    @State private var myBookings: [CustomerQuickBookingRow] = []
    @State private var isLoadingBookings = false

    var userEmail: String { UserDefaults.standard.string(forKey: "userEmail") ?? "Guest Customer" }
    var userName: String { UserDefaults.standard.string(forKey: "userName") ?? "Customer" }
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
                // Topbar
                HStack(spacing: 10) {
                    ManaLogoView(type: .horizontal, height: 30)

                    Spacer()

                    Button(action: fetchCustomerBookings) {
                        Image(systemName: "arrow.clockwise")
                            .font(.system(size: 14, weight: .bold))
                            .foregroundColor(.manaViolet)
                            .padding(7)
                            .background(Color.manaViolet.opacity(0.12))
                            .clipShape(Circle())
                    }

                    Button(action: { showProfileSheet = true }) {
                        Image(systemName: "person.crop.circle.fill")
                            .font(.system(size: 20, weight: .bold))
                            .foregroundColor(.manaViolet)
                            .padding(6)
                            .background(Color.manaViolet.opacity(0.12))
                            .clipShape(Circle())
                    }

                    if isLoggedIn {
                        Button(action: onLogout) {
                            Image(systemName: "rectangle.portrait.and.arrow.right")
                                .font(.system(size: 16, weight: .bold))
                                .foregroundColor(.red)
                                .padding(6)
                                .background(Color.red.opacity(0.1))
                                .clipShape(Circle())
                        }
                    }
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 10)
                .background(Color.manaSurfaceDark)

                Picker("Tabs", selection: $selectedTab) {
                    Text("Quick Bookings").tag(0)
                    Text("Saved").tag(1)
                }
                .pickerStyle(.segmented)
                .padding()

                ScrollView {
                    VStack(spacing: 12) {
                        if selectedTab == 0 {
                            if !isLoggedIn {
                                VStack(spacing: 10) {
                                    Image(systemName: "person.crop.circle.badge.exclamationmark")
                                        .font(.system(size: 38))
                                        .foregroundColor(.manaViolet)
                                    Text("Sign in as a Customer to track bookings")
                                        .font(.system(size: 14, weight: .bold))
                                        .foregroundColor(.manaTextPrimary)
                                    Text("Your instant doorstep Quick Service bookings and live technician GPS links will appear here.")
                                        .font(.system(size: 12))
                                        .foregroundColor(.manaTextSecondary)
                                        .multilineTextAlignment(.center)
                                }
                                .padding(20)
                                .frame(maxWidth: .infinity)
                                .background(Color.manaSurfaceDark)
                                .cornerRadius(14)
                            } else if isLoadingBookings {
                                ProgressView("Loading your Quick Bookings...")
                                    .padding(.vertical, 30)
                            } else if myBookings.isEmpty {
                                VStack(spacing: 10) {
                                    Image(systemName: "bolt.circle")
                                        .font(.system(size: 38))
                                        .foregroundColor(.manaTextSecondary)
                                    Text("No Quick Service bookings yet")
                                        .font(.system(size: 15, weight: .bold))
                                        .foregroundColor(.manaTextPrimary)
                                    Text("Book AC repair, Plumber, Electrician, Packers & Movers or any instant service from Home.")
                                        .font(.system(size: 12))
                                        .foregroundColor(.manaTextSecondary)
                                        .multilineTextAlignment(.center)
                                }
                                .padding(22)
                                .frame(maxWidth: .infinity)
                                .background(Color.manaSurfaceDark)
                                .cornerRadius(14)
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
                                    .manaGlassCard()
                                }
                            }
                        } else {
                            VStack(spacing: 10) {
                                Image(systemName: "heart.circle")
                                    .font(.system(size: 38))
                                    .foregroundColor(.pink)
                                Text("Saved Businesses")
                                    .font(.system(size: 15, weight: .bold))
                                    .foregroundColor(.manaTextPrimary)
                                Text("Businesses you bookmark across Tirupati will appear here.")
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaTextSecondary)
                                    .multilineTextAlignment(.center)
                            }
                            .padding(22)
                            .frame(maxWidth: .infinity)
                            .background(Color.manaSurfaceDark)
                            .cornerRadius(14)
                        }
                    }
                    .padding(.horizontal)
                }
            }
        }
        .onAppear {
            if isLoggedIn {
                fetchCustomerBookings()
            }
        }
        .sheet(isPresented: $showProfileSheet) {
            VStack(spacing: 18) {
                Capsule().fill(Color.gray.opacity(0.3)).frame(width: 40, height: 5).padding(.top, 10)
                HStack(spacing: 14) {
                    Image(systemName: "person.crop.circle.fill").font(.system(size: 48)).foregroundColor(.manaViolet)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(userName).font(.system(size: 17, weight: .bold)).foregroundColor(.manaTextPrimary)
                        Text(userEmail).font(.system(size: 13)).foregroundColor(.manaTextSecondary)
                    }
                    Spacer()
                }
                .padding(16).background(Color.manaSurfaceDark).cornerRadius(16)

                Button(action: {
                    showProfileSheet = false
                    GoogleSignInManager.shared.switchAccount { result in
                        if case .success(let token) = result {
                            performSocialLogin(token: token)
                        }
                    }
                }) {
                    HStack {
                        Image(systemName: "arrow.triangle.2.circlepath.circle.fill").font(.system(size: 20)).foregroundColor(.manaViolet)
                        Text("Switch Google Account").font(.system(size: 15, weight: .bold)).foregroundColor(.manaTextPrimary)
                        Spacer()
                        Image(systemName: "chevron.right").font(.system(size: 12, weight: .bold)).foregroundColor(.manaTextSecondary)
                    }
                    .padding(14).background(Color.white).cornerRadius(12)
                }

                if isLoggedIn {
                    Button(action: {
                        showProfileSheet = false
                        onLogout()
                    }) {
                        HStack {
                            Image(systemName: "rectangle.portrait.and.arrow.right.fill").font(.system(size: 18)).foregroundColor(.red)
                            Text("Sign Out").font(.system(size: 15, weight: .bold)).foregroundColor(.red)
                            Spacer()
                        }
                        .padding(14).background(Color.red.opacity(0.08)).cornerRadius(12)
                    }
                }
                Spacer()
            }
            .padding(.horizontal, 20)
            .background(Color.manaBackground.ignoresSafeArea())
        }
    }

    private func fetchCustomerBookings() {
        guard let token = UserDefaults.standard.string(forKey: "userToken"),
              let url = URL(string: "https://manacity.in/api/quick-bookings/customer/my-bookings") else { return }
        isLoadingBookings = true
        var req = URLRequest(url: url)
        req.httpMethod = "GET"
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        URLSession.shared.dataTask(with: req) { data, _, _ in
            DispatchQueue.main.async {
                self.isLoadingBookings = false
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

    private func performSocialLogin(token: String) {
        guard let url = URL(string: "https://manacity.in/api/auth/google") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["idToken": token, "portal": "CUSTOMER", "role": "CUSTOMER"])
        URLSession.shared.dataTask(with: req) { data, _, _ in
            DispatchQueue.main.async {
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let userObj = json["user"] as? [String: Any] else { return }
                if let t = json["token"] as? String { UserDefaults.standard.set(t, forKey: "userToken") }
                UserDefaults.standard.set(userObj["email"] as? String ?? "", forKey: "userEmail")
                UserDefaults.standard.set(userObj["name"] as? String ?? "", forKey: "userName")
                UserDefaults.standard.set(userObj["role"] as? String ?? "CUSTOMER", forKey: "userRole")
                self.fetchCustomerBookings()
            }
        }.resume()
    }
}
