import SwiftUI
import GoogleSignIn

enum AppScreen {
    case publicHome
    case customerLogin
    case businessLogin
    case registerBusiness
    case onboarding
    case adminDashboard
    case customerDashboard
    case superAdminConsole
}

struct ContentView: View {
    @State private var currentScreen: AppScreen = .publicHome
    @State private var selectedBusinessForWebsite: Business? = nil
    @State private var isCheckingBusinessRoute: Bool = false

    var body: some View {
        ZStack {
            Group {
                switch currentScreen {
                case .publicHome, .customerDashboard:
                    ZStack(alignment: .bottomTrailing) {
                        CustomerMainTabView(
                            onSelectBusiness: { biz in
                                selectedBusinessForWebsite = biz
                            },
                            onNavigateToLogin: { currentScreen = .customerLogin },
                            onNavigateToBusinessLogin: { currentScreen = .businessLogin },
                            onNavigateToRegister: { currentScreen = .registerBusiness },
                            onLogout: {
                                clearSession()
                                currentScreen = .publicHome
                            }
                        )

                        if let token = UserDefaults.standard.string(forKey: "userToken"), !token.isEmpty {
                            let role = (UserDefaults.standard.string(forKey: "userRole") ?? "").uppercased()
                            if role == "BUSINESS_OWNER" || role == "SUPER_ADMIN" {
                                Button(action: {
                                    currentScreen = role == "SUPER_ADMIN" ? .superAdminConsole : .adminDashboard
                                }) {
                                    HStack(spacing: 6) {
                                        Image(systemName: role == "SUPER_ADMIN" ? "shield.lefthalf.filled" : "building.2.fill")
                                            .font(.system(size: 12, weight: .bold))
                                        Text(role == "SUPER_ADMIN" ? "Super Admin" : "Business Portal")
                                            .font(.system(size: 12, weight: .bold))
                                    }
                                    .foregroundColor(.white)
                                    .padding(.horizontal, 14)
                                    .padding(.vertical, 10)
                                    .background(Color.manaEmerald)
                                    .cornerRadius(24)
                                    .shadow(color: Color.black.opacity(0.25), radius: 6, y: 3)
                                }
                                .padding(.trailing, 16)
                                .padding(.bottom, 64)
                            }
                        }
                    }

                case .customerLogin:
                    LoginView(
                        portalMode: .customer,
                        onLoginSuccess: { role in
                            routeAuthenticatedUser(role: role)
                        },
                        onSwitchPortal: { mode in
                            currentScreen = mode == .business ? .businessLogin : .customerLogin
                        },
                        onNavigateToRegister: { currentScreen = .registerBusiness },
                        onNavigateToHome: { currentScreen = .publicHome }
                    )

                case .businessLogin:
                    LoginView(
                        portalMode: .business,
                        onLoginSuccess: { role in
                            routeAuthenticatedUser(role: role)
                        },
                        onSwitchPortal: { mode in
                            currentScreen = mode == .business ? .businessLogin : .customerLogin
                        },
                        onNavigateToRegister: { currentScreen = .registerBusiness },
                        onNavigateToHome: { currentScreen = .publicHome }
                    )

                case .registerBusiness:
                    RegisterView(
                        onRegisterSuccess: { role in
                            routeAuthenticatedUser(role: role)
                        },
                        onNavigateToBusinessLogin: { currentScreen = .businessLogin },
                        onNavigateToHome: { currentScreen = .publicHome }
                    )

                case .onboarding:
                    OnboardingWizardView(
                        onComplete: {
                            currentScreen = .adminDashboard
                        },
                        onCancel: {
                            currentScreen = .adminDashboard
                        }
                    )

                case .adminDashboard:
                    AdminDashboardView(
                        onLogout: {
                            clearSession()
                            currentScreen = .publicHome
                        },
                        onExplore: {
                            currentScreen = .publicHome
                        },
                        onNavigateToWizard: {
                            currentScreen = .onboarding
                        }
                    )

                case .superAdminConsole:
                    SuperAdminConsoleView(
                        onLogout: {
                            clearSession()
                            currentScreen = .publicHome
                        }
                    )
                }
            }

            if isCheckingBusinessRoute {
                Color.black.opacity(0.35).ignoresSafeArea()
                ProgressView("Loading business workspace...")
                    .padding(20)
                    .background(Color.manaSurfaceDark)
                    .cornerRadius(14)
            }
        }
        .sheet(item: $selectedBusinessForWebsite) { biz in
            PublicBusinessWebsiteView(business: biz, onClose: { selectedBusinessForWebsite = nil })
                .preferredColorScheme(.light)
        }
        .preferredColorScheme(.light)
        .onAppear {
            checkExistingSession()
        }
        .onOpenURL { url in
            GIDSignIn.sharedInstance.handle(url)
        }
    }

    private func routeAuthenticatedUser(role: String) {
        switch role.uppercased() {
        case "SUPER_ADMIN":
            currentScreen = .superAdminConsole
        case "CUSTOMER":
            currentScreen = .customerDashboard
        default:
            checkBusinessOnboardingStateAndRoute()
        }
    }

    private func checkBusinessOnboardingStateAndRoute() {
        guard let token = UserDefaults.standard.string(forKey: "userToken"), !token.isEmpty,
              let url = URL(string: "https://manacity.in/api/business/onboarding-state") else {
            currentScreen = .adminDashboard
            return
        }

        isCheckingBusinessRoute = true
        var req = URLRequest(url: url)
        req.httpMethod = "GET"
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        URLSession.shared.dataTask(with: req) { data, _, _ in
            DispatchQueue.main.async {
                self.isCheckingBusinessRoute = false
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let bg = json["businessGroup"] as? [String: Any] else {
                    self.currentScreen = .onboarding
                    return
                }

                if let bgId = bg["id"] as? String, !bgId.isEmpty {
                    UserDefaults.standard.set(bgId, forKey: "businessGroupId")
                }
                if let bgName = bg["name"] as? String, !bgName.isEmpty {
                    UserDefaults.standard.set(bgName, forKey: "userBusinessName")
                }
                let isSetupComplete = bg["isSetupComplete"] as? Bool ?? false
                let status = bg["status"] as? String ?? "LIVE"
                let approvalStatus = bg["approvalStatus"] as? String ?? "APPROVED"
                let paymentMode = bg["paymentMode"] as? String ?? "BYPASSED"

                UserDefaults.standard.set(status, forKey: "businessStatus")
                UserDefaults.standard.set(approvalStatus, forKey: "businessApprovalStatus")
                UserDefaults.standard.set(paymentMode, forKey: "businessPaymentMode")

                // Only route brand-new unapproved profiles to Onboarding; already-LIVE businesses go straight to Dashboard
                let isAlreadyLive = (status == "LIVE" && approvalStatus != "PENDING_APPROVAL")
                if !isSetupComplete && !isAlreadyLive {
                    self.currentScreen = .onboarding
                } else {
                    self.currentScreen = .adminDashboard
                }
            }
        }.resume()
    }

    private func checkExistingSession() {
        if let token = UserDefaults.standard.string(forKey: "userToken"), !token.isEmpty {
            let role = UserDefaults.standard.string(forKey: "userRole") ?? "CUSTOMER"
            routeAuthenticatedUser(role: role)
            return
        }

        // Only restore Google Keychain session if user did NOT explicitly sign out
        if UserDefaults.standard.bool(forKey: "didExplicitLogout") {
            return
        }

        GoogleSignInManager.shared.restorePreviousSignIn { result in
            if case .success(let idToken) = result {
                performBackendAuth(idToken: idToken)
            }
        }
    }

    private func performBackendAuth(idToken: String) {
        guard let url = URL(string: "https://manacity.in/api/auth/google") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let body = ["idToken": idToken]
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: req) { data, _, _ in
            DispatchQueue.main.async {
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let userObj = json["user"] as? [String: Any],
                      let role = userObj["role"] as? String else { return }

                if let token = json["token"] as? String {
                    UserDefaults.standard.set(token, forKey: "userToken")
                }
                UserDefaults.standard.set(userObj["email"] as? String ?? "", forKey: "userEmail")
                UserDefaults.standard.set(userObj["name"] as? String ?? "", forKey: "userName")
                UserDefaults.standard.set(role, forKey: "userRole")
                UserDefaults.standard.set(userObj["businessName"] as? String ?? "\(userObj["name"] as? String ?? "User")'s Business", forKey: "userBusinessName")

                self.routeAuthenticatedUser(role: role)
            }
        }.resume()
    }

    private func clearSession() {
        GoogleSignInManager.shared.signOut()
        UserDefaults.standard.removeObject(forKey: "userToken")
        UserDefaults.standard.removeObject(forKey: "userRole")
        UserDefaults.standard.removeObject(forKey: "userEmail")
        UserDefaults.standard.removeObject(forKey: "userName")
        UserDefaults.standard.removeObject(forKey: "userBusinessName")
        UserDefaults.standard.removeObject(forKey: "businessStatus")
        UserDefaults.standard.removeObject(forKey: "businessApprovalStatus")
        UserDefaults.standard.removeObject(forKey: "businessPaymentMode")
        UserDefaults.standard.removeObject(forKey: "businessGroupId")
        UserDefaults.standard.removeObject(forKey: "openBillingAfterOnboarding")
        UserDefaults.standard.set(true, forKey: "didExplicitLogout")
    }
}

@main
struct ManaCityApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
                .preferredColorScheme(.light)
        }
    }
}
