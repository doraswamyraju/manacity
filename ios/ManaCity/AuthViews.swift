import SwiftUI

struct LoginView: View {
    let portalMode: AuthPortalMode
    let onLoginSuccess: (String) -> Void
    let onSwitchPortal: (AuthPortalMode) -> Void
    let onNavigateToRegister: () -> Void
    let onNavigateToHome: () -> Void

    @State private var isCustomerSignUp: Bool = false
    @State private var name: String = ""
    @State private var phone: String = ""
    @State private var email: String = ""
    @State private var password: String = ""
    @State private var errorMessage: String? = nil
    @State private var errorCode: String? = nil
    @State private var isLoading: Bool = false

    private var isBusinessPortal: Bool {
        portalMode == .business
    }

    var body: some View {
        ZStack {
            Color.manaBackground.ignoresSafeArea()

            VStack(spacing: 0) {
                // Top Navigation Bar with Back to Home
                HStack {
                    Button(action: onNavigateToHome) {
                        HStack(spacing: 6) {
                            Image(systemName: "chevron.left")
                                .font(.system(size: 14, weight: .bold))
                            Text("Home")
                                .font(.system(size: 14, weight: .semibold))
                        }
                        .foregroundColor(.manaViolet)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 6)
                        .background(Color.manaViolet.opacity(0.1))
                        .cornerRadius(20)
                    }

                    Spacer()

                    ManaLogoView(type: .horizontal, height: 28)
                }
                .padding(.horizontal, 16)
                .padding(.top, 8)
                .padding(.bottom, 8)

                ScrollView {
                    VStack(spacing: 18) {
                        // Header + Portal Badge
                        VStack(spacing: 8) {
                            ManaLogoView(type: .square, height: 72)

                            HStack(spacing: 6) {
                                Image(systemName: isBusinessPortal ? "building.2.fill" : "person.crop.circle.badge.checkmark")
                                    .font(.system(size: 11, weight: .bold))
                                Text(isBusinessPortal ? "BUSINESS & PARTNER LOGIN" : "CUSTOMER LOGIN & SIGN UP")
                                    .font(.system(size: 10, weight: .black))
                                    .tracking(0.5)
                            }
                            .foregroundColor(isBusinessPortal ? .manaEmerald : .manaViolet)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 5)
                            .background((isBusinessPortal ? Color.manaEmerald : Color.manaViolet).opacity(0.14))
                            .cornerRadius(20)

                            Text(
                                isBusinessPortal
                                    ? "Business Portal Sign In"
                                    : (isCustomerSignUp ? "Create Customer Account" : "Welcome Back")
                            )
                            .font(.system(size: 23, weight: .bold))
                            .foregroundColor(.manaTextPrimary)

                            Text(
                                isBusinessPortal
                                    ? "Sign in to manage your business profile, leads & bookings"
                                    : (isCustomerSignUp
                                        ? "Discover local businesses, book doorstep pros & track live arrival"
                                        : "Sign in as a customer to save businesses & track your bookings")
                            )
                            .font(.system(size: 13))
                            .foregroundColor(.manaTextSecondary)
                            .multilineTextAlignment(.center)
                            .padding(.horizontal, 12)
                        }
                        .padding(.top, 4)

                        VStack(alignment: .leading, spacing: 15) {
                            // Customer Sign In / Sign Up Switcher (Customer Portal ONLY)
                            if !isBusinessPortal {
                                HStack(spacing: 6) {
                                    Button(action: {
                                        isCustomerSignUp = false
                                        errorMessage = nil
                                        errorCode = nil
                                    }) {
                                        Text("Customer Login")
                                            .font(.system(size: 12, weight: .bold))
                                            .frame(maxWidth: .infinity)
                                            .padding(.vertical, 10)
                                            .background(!isCustomerSignUp ? Color.manaViolet : Color.manaBackground)
                                            .foregroundColor(!isCustomerSignUp ? .white : .manaTextSecondary)
                                            .cornerRadius(9)
                                    }

                                    Button(action: {
                                        isCustomerSignUp = true
                                        errorMessage = nil
                                        errorCode = nil
                                    }) {
                                        Text("Customer Sign Up")
                                            .font(.system(size: 12, weight: .bold))
                                            .frame(maxWidth: .infinity)
                                            .padding(.vertical, 10)
                                            .background(isCustomerSignUp ? Color.manaViolet : Color.manaBackground)
                                            .foregroundColor(isCustomerSignUp ? .white : .manaTextSecondary)
                                            .cornerRadius(9)
                                    }
                                }
                                .padding(4)
                                .background(Color.manaBackground)
                                .cornerRadius(12)
                                .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.manaBorder, lineWidth: 1))
                            }

                            // Error Alert Banner with Smart 1-Tap Portal Switch
                            if let error = errorMessage {
                                VStack(alignment: .leading, spacing: 8) {
                                    HStack(alignment: .top, spacing: 8) {
                                        Image(systemName: "exclamationmark.triangle.fill")
                                            .foregroundColor(.red)
                                        Text(error)
                                            .font(.system(size: 13))
                                            .foregroundColor(.red)
                                    }

                                    if errorCode == "BUSINESS_ACCOUNT_USE_BUSINESS_LOGIN" {
                                        Button(action: { onSwitchPortal(.business) }) {
                                            Text("Go to Business Login →")
                                                .font(.system(size: 12, weight: .bold))
                                                .foregroundColor(.white)
                                                .padding(.horizontal, 12)
                                                .padding(.vertical, 7)
                                                .background(Color.manaEmerald)
                                                .cornerRadius(8)
                                        }
                                    } else if errorCode == "CUSTOMER_ACCOUNT_USE_CUSTOMER_LOGIN" {
                                        Button(action: { onSwitchPortal(.customer) }) {
                                            Text("Go to Customer Login →")
                                                .font(.system(size: 12, weight: .bold))
                                                .foregroundColor(.white)
                                                .padding(.horizontal, 12)
                                                .padding(.vertical, 7)
                                                .background(Color.manaViolet)
                                                .cornerRadius(8)
                                        }
                                    } else if errorCode == "BUSINESS_ACCOUNT_NOT_FOUND" {
                                        Button(action: onNavigateToRegister) {
                                            Text("Register New Business →")
                                                .font(.system(size: 12, weight: .bold))
                                                .foregroundColor(.white)
                                                .padding(.horizontal, 12)
                                                .padding(.vertical, 7)
                                                .background(Color.manaViolet)
                                                .cornerRadius(8)
                                        }
                                    }
                                }
                                .padding(12)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(Color.red.opacity(0.1))
                                .cornerRadius(10)
                                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.red.opacity(0.3), lineWidth: 1))
                            }

                            // Google / Gmail 1-Click Authentication
                            Button(action: {
                                errorMessage = nil
                                errorCode = nil
                                GoogleSignInManager.shared.signIn { result in
                                    switch result {
                                    case .success(let idToken):
                                        performSocialLogin(token: idToken, provider: "google", email: nil, name: nil)
                                    case .failure(let error):
                                        errorMessage = error.localizedDescription
                                    }
                                }
                            }) {
                                HStack(spacing: 8) {
                                    Image(systemName: "g.circle.fill")
                                        .font(.system(size: 20))
                                        .foregroundColor(.red)
                                    Text(
                                        isBusinessPortal
                                            ? "Business Sign In with Google"
                                            : (isCustomerSignUp ? "Sign Up with Google / Gmail" : "Continue with Google / Gmail")
                                    )
                                    .font(.system(size: 14, weight: .semibold))
                                    .foregroundColor(.manaTextPrimary)
                                }
                                .frame(maxWidth: .infinity)
                                .frame(height: 48)
                                .background(Color.white)
                                .cornerRadius(10)
                                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                            }

                            Text(
                                isBusinessPortal
                                    ? "⚡ Existing Business / Admin Gmail Sign-In"
                                    : "⚡ 1-Click Customer Sign-In / Sign-Up"
                            )
                            .font(.system(size: 11, weight: .bold))
                            .foregroundColor(isBusinessPortal ? .manaEmerald : .manaViolet)
                            .frame(maxWidth: .infinity, alignment: .center)

                            // Divider
                            HStack {
                                Rectangle().frame(height: 1).foregroundColor(Color.manaBorder)
                                Text(!isBusinessPortal && isCustomerSignUp ? "or sign up with email" : "or sign in with email")
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaTextSecondary)
                                Rectangle().frame(height: 1).foregroundColor(Color.manaBorder)
                            }
                            .padding(.vertical, 2)

                            // Customer Sign Up Extra Fields
                            if !isBusinessPortal && isCustomerSignUp {
                                VStack(alignment: .leading, spacing: 6) {
                                    Text("Full Name *")
                                        .font(.system(size: 13, weight: .semibold))
                                        .foregroundColor(.manaTextPrimary)
                                    TextField("Enter your full name", text: $name)
                                        .padding()
                                        .background(Color.white)
                                        .cornerRadius(10)
                                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                                        .foregroundColor(.manaTextPrimary)
                                }

                                VStack(alignment: .leading, spacing: 6) {
                                    Text("10-Digit Mobile (Optional)")
                                        .font(.system(size: 13, weight: .semibold))
                                        .foregroundColor(.manaTextPrimary)
                                    TextField("9876543210", text: $phone)
                                        .keyboardType(.phonePad)
                                        .padding()
                                        .background(Color.white)
                                        .cornerRadius(10)
                                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                                        .foregroundColor(.manaTextPrimary)
                                }
                            }

                            // Email & Password Inputs
                            VStack(alignment: .leading, spacing: 6) {
                                Text("Email Address *")
                                    .font(.system(size: 13, weight: .semibold))
                                    .foregroundColor(.manaTextPrimary)
                                TextField(isBusinessPortal ? "owner@business.com" : "you@gmail.com", text: $email)
                                    .keyboardType(.emailAddress)
                                    .autocapitalization(.none)
                                    .padding()
                                    .background(Color.white)
                                    .cornerRadius(10)
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                                    .foregroundColor(.manaTextPrimary)
                            }

                            VStack(alignment: .leading, spacing: 6) {
                                Text("Password *")
                                    .font(.system(size: 13, weight: .semibold))
                                    .foregroundColor(.manaTextPrimary)
                                SecureField(!isBusinessPortal && isCustomerSignUp ? "At least 6 characters" : "••••••••", text: $password)
                                    .padding()
                                    .background(Color.white)
                                    .cornerRadius(10)
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                                    .foregroundColor(.manaTextPrimary)
                            }

                            ManaGradientButton(
                                title: isLoading
                                    ? (!isBusinessPortal && isCustomerSignUp ? "Creating Account..." : "Signing In...")
                                    : (isBusinessPortal
                                        ? "Sign In to Business Portal"
                                        : (isCustomerSignUp ? "Create Customer Account" : "Sign In as Customer"))
                            ) {
                                errorMessage = nil
                                errorCode = nil
                                if !isBusinessPortal && isCustomerSignUp {
                                    if name.trimmingCharacters(in: .whitespaces).isEmpty || email.trimmingCharacters(in: .whitespaces).isEmpty || password.isEmpty {
                                        errorMessage = "Please enter your name, email, and password."
                                    } else if password.count < 6 {
                                        errorMessage = "Password must be at least 6 characters."
                                    } else {
                                        performCustomerSignUp()
                                    }
                                } else {
                                    if email.trimmingCharacters(in: .whitespaces).isEmpty || password.isEmpty {
                                        errorMessage = "Please fill in email and password."
                                    } else {
                                        performEmailLogin()
                                    }
                                }
                            }
                            .padding(.top, 4)

                            // Portal Switch Footer
                            Divider().padding(.vertical, 4)

                            if !isBusinessPortal {
                                VStack(spacing: 8) {
                                    Text("Own a business on ManaCity?")
                                        .font(.system(size: 12))
                                        .foregroundColor(.manaTextSecondary)

                                    Button(action: { onSwitchPortal(.business) }) {
                                        HStack(spacing: 8) {
                                            Image(systemName: "building.2.fill")
                                                .font(.system(size: 14, weight: .bold))
                                            Text("Business Login →")
                                                .font(.system(size: 14, weight: .bold))
                                        }
                                        .foregroundColor(.manaEmerald)
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 12)
                                        .background(Color.manaEmerald.opacity(0.12))
                                        .cornerRadius(10)
                                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaEmerald.opacity(0.5), lineWidth: 1.5))
                                    }
                                }
                            } else {
                                VStack(spacing: 10) {
                                    Button(action: onNavigateToRegister) {
                                        HStack(spacing: 8) {
                                            Image(systemName: "sparkles")
                                                .font(.system(size: 14, weight: .bold))
                                            Text("New Business? List Your Business →")
                                                .font(.system(size: 13, weight: .bold))
                                        }
                                        .foregroundColor(.manaViolet)
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 12)
                                        .background(Color.manaViolet.opacity(0.1))
                                        .cornerRadius(10)
                                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaViolet.opacity(0.4), lineWidth: 1.5))
                                    }

                                    Button(action: { onSwitchPortal(.customer) }) {
                                        HStack(spacing: 5) {
                                            Image(systemName: "arrow.left")
                                                .font(.system(size: 12, weight: .bold))
                                            Text("Back to Customer Login")
                                                .font(.system(size: 13, weight: .semibold))
                                        }
                                        .foregroundColor(.manaTextSecondary)
                                    }
                                }
                            }
                        }
                        .padding(18)
                        .background(Color.manaSurfaceDark)
                        .cornerRadius(18)
                        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Color.manaBorder, lineWidth: 1))
                        .padding(.horizontal, 16)
                        .padding(.bottom, 24)
                    }
                }
            }
        }
        .onChange(of: portalMode) { _ in
            errorMessage = nil
            errorCode = nil
            if isBusinessPortal {
                isCustomerSignUp = false
            }
        }
    }

    private func saveUserSession(json: [String: Any], userObj: [String: Any], role: String) {
        if let token = json["token"] as? String {
            UserDefaults.standard.set(token, forKey: "userToken")
        }
        UserDefaults.standard.set(userObj["email"] as? String ?? "", forKey: "userEmail")
        UserDefaults.standard.set(userObj["name"] as? String ?? "", forKey: "userName")
        UserDefaults.standard.set(role, forKey: "userRole")
        UserDefaults.standard.set(
            userObj["businessName"] as? String ?? "\(userObj["name"] as? String ?? "User")'s Business",
            forKey: "userBusinessName"
        )
        UserDefaults.standard.set(false, forKey: "didExplicitLogout")
    }

    private func performCustomerSignUp() {
        isLoading = true
        errorMessage = nil
        errorCode = nil
        guard let url = URL(string: "https://manacity.in/api/auth/register") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        var body: [String: Any] = [
            "name": name.trimmingCharacters(in: .whitespaces),
            "email": email.trimmingCharacters(in: .whitespaces).lowercased(),
            "password": password,
            "role": "CUSTOMER"
        ]
        if !phone.trimmingCharacters(in: .whitespaces).isEmpty {
            body["phone"] = phone.trimmingCharacters(in: .whitespaces)
        }
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: req) { data, _, error in
            DispatchQueue.main.async {
                isLoading = false
                if let error = error {
                    errorMessage = "Network error: \(error.localizedDescription)"
                    return
                }
                guard let data = data, let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    errorMessage = "Invalid response from server."
                    return
                }

                if let errText = json["error"] as? String {
                    errorMessage = errText
                    errorCode = json["code"] as? String
                } else if let userObj = json["user"] as? [String: Any], let role = userObj["role"] as? String {
                    saveUserSession(json: json, userObj: userObj, role: role)
                    onLoginSuccess(role)
                } else {
                    errorMessage = "Could not create customer account."
                }
            }
        }.resume()
    }

    private func performEmailLogin() {
        isLoading = true
        errorMessage = nil
        errorCode = nil
        guard let url = URL(string: "https://manacity.in/api/auth/login") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let body: [String: String] = [
            "email": email.trimmingCharacters(in: .whitespaces).lowercased(),
            "password": password,
            "portal": isBusinessPortal ? "BUSINESS" : "CUSTOMER"
        ]
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: req) { data, _, error in
            DispatchQueue.main.async {
                isLoading = false
                if let error = error {
                    errorMessage = "Network error: \(error.localizedDescription)"
                    return
                }
                guard let data = data, let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    errorMessage = "Invalid response from server."
                    return
                }

                if let errText = json["error"] as? String {
                    errorMessage = errText
                    errorCode = json["code"] as? String
                } else if let userObj = json["user"] as? [String: Any], let role = userObj["role"] as? String {
                    saveUserSession(json: json, userObj: userObj, role: role)
                    onLoginSuccess(role)
                } else {
                    errorMessage = "Authentication failed. Please check your credentials."
                }
            }
        }.resume()
    }

    private func performSocialLogin(token: String, provider: String, email: String?, name: String?) {
        isLoading = true
        errorMessage = nil
        errorCode = nil
        let endpoint = provider == "apple" ? "/api/auth/apple" : "/api/auth/google"
        guard let url = URL(string: "https://manacity.in\(endpoint)") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        var body: [String: Any] = [
            "identityToken": token,
            "idToken": token,
            "portal": isBusinessPortal ? "BUSINESS" : "CUSTOMER"
        ]
        if !isBusinessPortal {
            body["role"] = "CUSTOMER"
        }
        if let email = email { body["email"] = email }
        if let name = name { body["name"] = name }
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: req) { data, _, error in
            DispatchQueue.main.async {
                isLoading = false
                if let error = error {
                    errorMessage = "Network error: \(error.localizedDescription)"
                    return
                }
                guard let data = data, let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    errorMessage = "Invalid response from server."
                    return
                }

                if let errText = json["error"] as? String {
                    errorMessage = errText
                    errorCode = json["code"] as? String
                } else if let userObj = json["user"] as? [String: Any], let role = userObj["role"] as? String {
                    saveUserSession(json: json, userObj: userObj, role: role)
                    onLoginSuccess(role)
                } else {
                    errorMessage = "\(provider.capitalized) authentication failed."
                }
            }
        }.resume()
    }
}

// MARK: - List Your Business (Strictly New Business Signups Only)
struct RegisterView: View {
    let onRegisterSuccess: (String) -> Void
    let onNavigateToBusinessLogin: () -> Void
    let onNavigateToHome: () -> Void

    @State private var businessName: String = ""
    @State private var name: String = ""
    @State private var email: String = ""
    @State private var phone: String = ""
    @State private var city: String = "tirupati"
    @State private var password: String = ""
    @State private var errorMessage: String? = nil
    @State private var isLoading: Bool = false

    let cities = ["tirupati", "hyderabad", "vijayawada", "visakhapatnam", "chennai", "bangalore"]

    var body: some View {
        ZStack {
            Color.manaBackground.ignoresSafeArea()

            VStack(spacing: 0) {
                // Top Navigation Bar with Back to Home
                HStack {
                    Button(action: onNavigateToHome) {
                        HStack(spacing: 6) {
                            Image(systemName: "chevron.left")
                                .font(.system(size: 14, weight: .bold))
                            Text("Home")
                                .font(.system(size: 14, weight: .semibold))
                        }
                        .foregroundColor(.manaViolet)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 6)
                        .background(Color.manaViolet.opacity(0.1))
                        .cornerRadius(20)
                    }

                    Spacer()

                    ManaLogoView(type: .horizontal, height: 28)
                }
                .padding(.horizontal, 16)
                .padding(.top, 8)
                .padding(.bottom, 8)

                ScrollView {
                    VStack(spacing: 18) {
                        VStack(spacing: 8) {
                            ManaLogoView(type: .square, height: 72)

                            HStack(spacing: 6) {
                                Image(systemName: "building.2.fill")
                                    .font(.system(size: 11, weight: .bold))
                                Text("NEW BUSINESS REGISTRATION ONLY")
                                    .font(.system(size: 10, weight: .black))
                                    .tracking(0.5)
                            }
                            .foregroundColor(.manaViolet)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 5)
                            .background(Color.manaViolet.opacity(0.14))
                            .cornerRadius(20)

                            Text("List Your Business")
                                .font(.system(size: 23, weight: .bold))
                                .foregroundColor(.manaTextPrimary)
                            Text("Register a new business account to start onboarding")
                                .font(.system(size: 13))
                                .foregroundColor(.manaTextSecondary)
                                .multilineTextAlignment(.center)
                        }

                        VStack(alignment: .leading, spacing: 14) {
                            if let error = errorMessage {
                                VStack(alignment: .leading, spacing: 8) {
                                    HStack(alignment: .top, spacing: 8) {
                                        Image(systemName: "exclamationmark.triangle.fill")
                                            .foregroundColor(.red)
                                        Text(error)
                                            .font(.system(size: 13))
                                            .foregroundColor(.red)
                                    }

                                    Button(action: onNavigateToBusinessLogin) {
                                        Text("Go to Business Login →")
                                            .font(.system(size: 12, weight: .bold))
                                            .foregroundColor(.white)
                                            .padding(.horizontal, 12)
                                            .padding(.vertical, 7)
                                            .background(Color.manaEmerald)
                                            .cornerRadius(8)
                                    }
                                }
                                .padding(12)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(Color.red.opacity(0.1))
                                .cornerRadius(10)
                                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.red.opacity(0.3), lineWidth: 1))
                            }

                            VStack(alignment: .leading, spacing: 6) {
                                Text("Business Name *")
                                    .font(.system(size: 13, weight: .semibold))
                                    .foregroundColor(.manaTextPrimary)
                                TextField("e.g. Rajugari Ventures", text: $businessName)
                                    .padding()
                                    .background(Color.white)
                                    .cornerRadius(10)
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                                    .foregroundColor(.manaTextPrimary)
                            }

                            VStack(alignment: .leading, spacing: 6) {
                                Text("Owner Full Name *")
                                    .font(.system(size: 13, weight: .semibold))
                                    .foregroundColor(.manaTextPrimary)
                                TextField("e.g. Doraswamy Raju", text: $name)
                                    .padding()
                                    .background(Color.white)
                                    .cornerRadius(10)
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                                    .foregroundColor(.manaTextPrimary)
                            }

                            VStack(alignment: .leading, spacing: 6) {
                                Text("Business Email Address *")
                                    .font(.system(size: 13, weight: .semibold))
                                    .foregroundColor(.manaTextPrimary)
                                TextField("owner@business.com", text: $email)
                                    .keyboardType(.emailAddress)
                                    .autocapitalization(.none)
                                    .padding()
                                    .background(Color.white)
                                    .cornerRadius(10)
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                                    .foregroundColor(.manaTextPrimary)
                            }

                            HStack(spacing: 10) {
                                VStack(alignment: .leading, spacing: 6) {
                                    Text("10-Digit Mobile *")
                                        .font(.system(size: 13, weight: .semibold))
                                        .foregroundColor(.manaTextPrimary)
                                    TextField("9876543210", text: $phone)
                                        .keyboardType(.phonePad)
                                        .padding()
                                        .background(Color.white)
                                        .cornerRadius(10)
                                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                                        .foregroundColor(.manaTextPrimary)
                                }

                                VStack(alignment: .leading, spacing: 6) {
                                    Text("Primary City")
                                        .font(.system(size: 13, weight: .semibold))
                                        .foregroundColor(.manaTextPrimary)
                                    Picker("City", selection: $city) {
                                        ForEach(cities, id: \.self) { c in
                                            Text(c.capitalized).tag(c)
                                        }
                                    }
                                    .pickerStyle(.menu)
                                    .frame(maxWidth: .infinity, minHeight: 52)
                                    .background(Color.white)
                                    .cornerRadius(10)
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                                }
                            }

                            VStack(alignment: .leading, spacing: 6) {
                                Text("Password *")
                                    .font(.system(size: 13, weight: .semibold))
                                    .foregroundColor(.manaTextPrimary)
                                SecureField("At least 6 characters", text: $password)
                                    .padding()
                                    .background(Color.white)
                                    .cornerRadius(10)
                                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                                    .foregroundColor(.manaTextPrimary)
                            }

                            ManaGradientButton(title: isLoading ? "Setting up Business..." : "Register New Business") {
                                if businessName.trimmingCharacters(in: .whitespaces).isEmpty || name.trimmingCharacters(in: .whitespaces).isEmpty || email.trimmingCharacters(in: .whitespaces).isEmpty || phone.trimmingCharacters(in: .whitespaces).isEmpty || password.isEmpty {
                                    errorMessage = "Please fill in all required fields including Business Name and Mobile."
                                } else if password.count < 6 {
                                    errorMessage = "Password must be at least 6 characters."
                                } else {
                                    errorMessage = nil
                                    performRegistration()
                                }
                            }
                            .padding(.top, 6)

                            HStack {
                                Rectangle().frame(height: 1).foregroundColor(Color.manaBorder)
                                Text("or 1-click new business signup")
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaTextSecondary)
                                Rectangle().frame(height: 1).foregroundColor(Color.manaBorder)
                            }

                            // Google New Business Sign Up Button
                            Button(action: {
                                errorMessage = nil
                                GoogleSignInManager.shared.signIn { result in
                                    switch result {
                                    case .success(let idToken):
                                        performSocialRegistration(token: idToken, provider: "google", email: nil, name: nil)
                                    case .failure(let error):
                                        errorMessage = error.localizedDescription
                                    }
                                }
                            }) {
                                HStack(spacing: 8) {
                                    Image(systemName: "g.circle.fill")
                                        .font(.system(size: 20))
                                        .foregroundColor(.red)
                                    Text("Sign Up New Business with Google")
                                        .font(.system(size: 14, weight: .semibold))
                                        .foregroundColor(.manaTextPrimary)
                                }
                                .frame(maxWidth: .infinity)
                                .frame(height: 46)
                                .background(Color.white)
                                .cornerRadius(10)
                                .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.manaBorder, lineWidth: 1.5))
                            }

                            HStack {
                                Text("Already have a business account?")
                                    .font(.system(size: 13))
                                    .foregroundColor(.manaTextSecondary)
                                Button(action: onNavigateToBusinessLogin) {
                                    Text("Business Login →")
                                        .font(.system(size: 13, weight: .bold))
                                        .foregroundColor(.manaEmerald)
                                }
                            }
                            .frame(maxWidth: .infinity, alignment: .center)
                            .padding(.top, 4)
                        }
                        .padding(18)
                        .background(Color.manaSurfaceDark)
                        .cornerRadius(18)
                        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Color.manaBorder, lineWidth: 1))
                        .padding(.horizontal, 16)
                        .padding(.bottom, 24)
                    }
                }
            }
        }
    }

    private func saveUserSession(json: [String: Any], userObj: [String: Any], role: String) {
        if let token = json["token"] as? String {
            UserDefaults.standard.set(token, forKey: "userToken")
        }
        UserDefaults.standard.set(userObj["email"] as? String ?? "", forKey: "userEmail")
        UserDefaults.standard.set(userObj["name"] as? String ?? "", forKey: "userName")
        UserDefaults.standard.set(role, forKey: "userRole")
        let resolvedBiz = !businessName.trimmingCharacters(in: .whitespaces).isEmpty
            ? businessName.trimmingCharacters(in: .whitespaces)
            : (userObj["businessName"] as? String ?? "\(userObj["name"] as? String ?? "User")'s Business")
        UserDefaults.standard.set(resolvedBiz, forKey: "userBusinessName")
        UserDefaults.standard.set(false, forKey: "didExplicitLogout")
    }

    private func performRegistration() {
        isLoading = true
        errorMessage = nil
        guard let url = URL(string: "https://manacity.in/api/auth/register") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let body: [String: Any] = [
            "name": name.trimmingCharacters(in: .whitespaces),
            "businessName": businessName.trimmingCharacters(in: .whitespaces),
            "email": email.trimmingCharacters(in: .whitespaces).lowercased(),
            "phone": phone.trimmingCharacters(in: .whitespaces),
            "city": city,
            "password": password,
            "role": "BUSINESS_OWNER",
            "signupOnly": true
        ]
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: req) { data, _, error in
            DispatchQueue.main.async {
                isLoading = false
                if let error = error {
                    errorMessage = "Network error: \(error.localizedDescription)"
                    return
                }
                guard let data = data, let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    errorMessage = "Invalid response from server."
                    return
                }

                if let errText = json["error"] as? String {
                    errorMessage = errText
                } else if let userObj = json["user"] as? [String: Any], let role = userObj["role"] as? String {
                    saveUserSession(json: json, userObj: userObj, role: role)
                    onRegisterSuccess(role)
                } else {
                    errorMessage = "Registration failed. Please try again."
                }
            }
        }.resume()
    }

    private func performSocialRegistration(token: String, provider: String, email: String?, name: String?) {
        isLoading = true
        errorMessage = nil
        let endpoint = provider == "apple" ? "/api/auth/apple" : "/api/auth/google"
        guard let url = URL(string: "https://manacity.in\(endpoint)") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        var body: [String: Any] = [
            "identityToken": token,
            "idToken": token,
            "role": "BUSINESS_OWNER",
            "signupOnly": true
        ]
        if let email = email { body["email"] = email }
        if let name = name { body["name"] = name }
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: req) { data, _, error in
            DispatchQueue.main.async {
                isLoading = false
                if let error = error {
                    errorMessage = "Network error: \(error.localizedDescription)"
                    return
                }
                guard let data = data, let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    errorMessage = "Invalid response from server."
                    return
                }

                if let errText = json["error"] as? String {
                    errorMessage = errText
                } else if let userObj = json["user"] as? [String: Any], let role = userObj["role"] as? String {
                    saveUserSession(json: json, userObj: userObj, role: role)
                    onRegisterSuccess(role)
                } else {
                    errorMessage = "\(provider.capitalized) registration failed."
                }
            }
        }.resume()
    }
}
