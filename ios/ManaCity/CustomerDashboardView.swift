import SwiftUI

struct CustomerDashboardView: View {
    let onNavigateToLogin: () -> Void
    let onNavigateToBusinessLogin: () -> Void
    let onNavigateToRegister: () -> Void
    let onLogout: () -> Void

    init(
        onNavigateToLogin: @escaping () -> Void = {},
        onNavigateToBusinessLogin: @escaping () -> Void = {},
        onNavigateToRegister: @escaping () -> Void = {},
        onLogout: @escaping () -> Void
    ) {
        self.onNavigateToLogin = onNavigateToLogin
        self.onNavigateToBusinessLogin = onNavigateToBusinessLogin
        self.onNavigateToRegister = onNavigateToRegister
        self.onLogout = onLogout
    }

    @State private var showPrivacyModal = false
    @State private var showTermsModal = false
    @State private var showDeleteModal = false

    var userEmail: String { UserDefaults.standard.string(forKey: "userEmail") ?? "" }
    var userName: String { UserDefaults.standard.string(forKey: "userName") ?? "Guest User" }
    var userRole: String { (UserDefaults.standard.string(forKey: "userRole") ?? "").uppercased() }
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
                HStack {
                    ManaLogoView(type: .horizontal, height: 28)
                    Spacer()
                    Text("Account")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundColor(.manaTextSecondary)
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 12)
                .background(Color.manaSurfaceDark)
                .overlay(Rectangle().frame(height: 1).foregroundColor(Color.manaBorder), alignment: .bottom)

                ScrollView(showsIndicators: false) {
                    VStack(spacing: 16) {
                        // Profile / Sign-In Hero Card
                        if isLoggedIn {
                            HStack(spacing: 14) {
                                Image(systemName: "person.crop.circle.fill")
                                    .font(.system(size: 50))
                                    .foregroundColor(.manaViolet)
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(userName)
                                        .font(.system(size: 17, weight: .bold))
                                        .foregroundColor(.manaTextPrimary)
                                    if !userEmail.isEmpty {
                                        Text(userEmail)
                                            .font(.system(size: 13))
                                            .foregroundColor(.manaTextSecondary)
                                    }
                                    StatusBadge(status: userRole.isEmpty ? "CUSTOMER" : userRole)
                                }
                                Spacer()
                            }
                            .padding(16)
                            .background(Color.manaSurfaceDark)
                            .cornerRadius(16)
                            .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.manaBorder, lineWidth: 1))
                        } else {
                            VStack(spacing: 12) {
                                Image(systemName: "person.crop.circle.badge.plus")
                                    .font(.system(size: 46))
                                    .foregroundColor(.manaViolet)
                                Text("Sign In to Your ManaCity Account")
                                    .font(.system(size: 17, weight: .bold))
                                    .foregroundColor(.manaTextPrimary)
                                Text("Book doorstep Quick Services, track technicians live, and save your favourite Tirupati businesses.")
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaTextSecondary)
                                    .multilineTextAlignment(.center)

                                Button(action: onNavigateToLogin) {
                                    Text("Customer Login / Sign Up")
                                        .font(.system(size: 14, weight: .bold))
                                        .foregroundColor(.white)
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 12)
                                        .background(Color.manaViolet)
                                        .cornerRadius(12)
                                }
                            }
                            .padding(20)
                            .background(Color.manaSurfaceDark)
                            .cornerRadius(16)
                            .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.manaBorder, lineWidth: 1))
                        }

                        // For Business Owners Section
                        VStack(alignment: .leading, spacing: 10) {
                            Text("FOR LOCAL BUSINESS OWNERS")
                                .font(.system(size: 11, weight: .black))
                                .foregroundColor(.manaTextSecondary)
                                .tracking(0.5)

                            Button(action: onNavigateToRegister) {
                                HStack(spacing: 12) {
                                    Image(systemName: "sparkles")
                                        .font(.system(size: 18))
                                        .foregroundColor(.manaViolet)
                                        .frame(width: 36, height: 36)
                                        .background(Color.manaViolet.opacity(0.12))
                                        .cornerRadius(10)
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text("List Your Business")
                                            .font(.system(size: 14, weight: .bold))
                                            .foregroundColor(.manaTextPrimary)
                                        Text("Register a new business on ManaCity")
                                            .font(.system(size: 11))
                                            .foregroundColor(.manaTextSecondary)
                                    }
                                    Spacer()
                                    Image(systemName: "chevron.right")
                                        .font(.system(size: 12, weight: .bold))
                                        .foregroundColor(.manaTextSecondary)
                                }
                                .padding(12)
                                .background(Color.manaSurfaceDark)
                                .cornerRadius(12)
                                .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.manaBorder, lineWidth: 1))
                            }

                            Button(action: onNavigateToBusinessLogin) {
                                HStack(spacing: 12) {
                                    Image(systemName: "building.2.fill")
                                        .font(.system(size: 18))
                                        .foregroundColor(.manaEmerald)
                                        .frame(width: 36, height: 36)
                                        .background(Color.manaEmerald.opacity(0.12))
                                        .cornerRadius(10)
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text("Business Partner Login")
                                            .font(.system(size: 14, weight: .bold))
                                            .foregroundColor(.manaTextPrimary)
                                        Text("Manage leads, Quick Bookings & storefront")
                                            .font(.system(size: 11))
                                            .foregroundColor(.manaTextSecondary)
                                    }
                                    Spacer()
                                    Image(systemName: "chevron.right")
                                        .font(.system(size: 12, weight: .bold))
                                        .foregroundColor(.manaTextSecondary)
                                }
                                .padding(12)
                                .background(Color.manaSurfaceDark)
                                .cornerRadius(12)
                                .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.manaBorder, lineWidth: 1))
                            }
                        }

                        // Legal & Account Actions
                        VStack(spacing: 10) {
                            HStack(spacing: 12) {
                                Button(action: { showPrivacyModal = true }) {
                                    Text("Privacy Policy")
                                        .font(.system(size: 12, weight: .semibold))
                                        .foregroundColor(.manaTextSecondary)
                                }
                                Text("•").foregroundColor(.manaTextSecondary)
                                Button(action: { showTermsModal = true }) {
                                    Text("Terms")
                                        .font(.system(size: 12, weight: .semibold))
                                        .foregroundColor(.manaTextSecondary)
                                }
                                if isLoggedIn {
                                    Text("•").foregroundColor(.manaTextSecondary)
                                    Button(action: { showDeleteModal = true }) {
                                        Text("Delete Account")
                                            .font(.system(size: 12, weight: .semibold))
                                            .foregroundColor(.red)
                                    }
                                }
                            }
                            .padding(.top, 4)

                            if isLoggedIn {
                                Button(action: onLogout) {
                                    HStack {
                                        Image(systemName: "rectangle.portrait.and.arrow.right.fill")
                                            .font(.system(size: 16))
                                        Text("Sign Out")
                                            .font(.system(size: 14, weight: .bold))
                                    }
                                    .foregroundColor(.red)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 12)
                                    .background(Color.red.opacity(0.08))
                                    .cornerRadius(12)
                                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.red.opacity(0.25), lineWidth: 1))
                                }
                            }
                        }
                    }
                    .padding(16)
                    .padding(.bottom, 90)
                }
            }
        }
        .sheet(isPresented: $showPrivacyModal) {
            PrivacyAndTermsView(mode: .privacy, onClose: { showPrivacyModal = false })
                .preferredColorScheme(.light)
        }
        .sheet(isPresented: $showTermsModal) {
            PrivacyAndTermsView(mode: .terms, onClose: { showTermsModal = false })
                .preferredColorScheme(.light)
        }
        .sheet(isPresented: $showDeleteModal) {
            PrivacyAndTermsView(mode: .deleteAccount, onClose: { showDeleteModal = false })
                .preferredColorScheme(.light)
        }
    }
}
