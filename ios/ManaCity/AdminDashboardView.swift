import SwiftUI

struct UserProfileData: Codable {
    let id: String?
    let email: String?
    let name: String?
    let role: String?
    let profilePicture: String?
    let businessName: String?
}

struct BillingPlanItem: Identifiable {
    let id: String
    let planKey: String
    let title: String
    let description: String
    let onboardingFeeInr: Double
    let monthlyPriceInr: Double
    let features: [String]
}

struct BillingTransactionItem: Identifiable {
    let id: String
    let planTitle: String
    let amountPaidInr: Double
    let monthlyAmountInr: Double
    let status: String
    let invoiceNumber: String?
    let createdAt: String
}

struct BusinessQuickBookingItem: Identifiable {
    let id: String
    let bookingCode: String
    let serviceName: String
    let customerName: String
    let customerPhone: String
    let locality: String
    let address: String
    let scheduledSlot: String
    let status: String
    let arrivalOtp: String?
    let technicianName: String
    let technicianPhone: String
    let techTrackingToken: String?
    let estimatedTotalInr: Double?
}

struct AdminDashboardView: View {
    let onLogout: () -> Void
    let onExplore: () -> Void
    let onNavigateToWizard: () -> Void

    @State private var selectedTab: Int = 0
    @State private var userProfile: UserProfileData? = UserProfileData(
        id: nil,
        email: UserDefaults.standard.string(forKey: "userEmail"),
        name: UserDefaults.standard.string(forKey: "userName"),
        role: UserDefaults.standard.string(forKey: "userRole"),
        profilePicture: nil,
        businessName: UserDefaults.standard.string(forKey: "userBusinessName")
    )

    // Live Business Approval & Subscription State
    @State private var businessGroupId: String = UserDefaults.standard.string(forKey: "businessGroupId") ?? ""
    @State private var businessStatus: String = UserDefaults.standard.string(forKey: "businessStatus") ?? "LIVE"
    @State private var approvalStatus: String = UserDefaults.standard.string(forKey: "businessApprovalStatus") ?? "APPROVED"
    @State private var paymentMode: String = UserDefaults.standard.string(forKey: "businessPaymentMode") ?? "BYPASSED"
    @State private var selectedPlanKey: String? = nil
    @State private var hasLetsTrackAddon: Bool = false
    @State private var subscriptionTier: String = "FREE"
    @State private var subscriptionStatus: String = "ACTIVE"
    @State private var autopayStatus: String? = nil
    @State private var nextBillingAt: String? = nil
    @State private var monthlyAmountInr: Double = 0
    @State private var transactions: [BillingTransactionItem] = []

    @State private var isLoadingProfile: Bool = false
    @State private var showProfileSheet: Bool = false
    @State private var showOnboardingWizard: Bool = false
    @State private var showPrivacyModal: Bool = false
    @State private var showTermsModal: Bool = false
    @State private var showDeleteAccountModal: Bool = false
    @State private var showOptionsDrawerSheet: Bool = false

    // Marketing Hub (GMB & Meta) is intentionally hidden to match web Pro package scope
    let tabs = [
        "Overview",             // 0
        "Quick Bookings",       // 1
        "Leads (LMS)",          // 2
        "Products & Services",  // 3
        "Reviews & QR",         // 4
        "Website Builder",      // 5
        "Locations",            // 6
        "Billing & Plans",      // 7
        "Referrals"             // 8
    ]

    @State private var leads: [Lead] = []

    private var isSuperAdmin: Bool {
        (userProfile?.role ?? "").uppercased() == "SUPER_ADMIN"
    }

    private var isProPlan: Bool {
        isSuperAdmin || (subscriptionStatus.uppercased() == "ACTIVE" && subscriptionTier.uppercased() != "FREE")
    }

    private var isPendingApproval: Bool {
        !isSuperAdmin && (businessStatus == "PENDING_APPROVAL" || approvalStatus == "PENDING_APPROVAL")
    }

    private var hasPaidForPending: Bool {
        paymentMode == "PAID_PENDING_APPROVAL" || transactions.contains(where: { $0.status == "PAID" })
    }

    private var isCurrentTabProLocked: Bool {
        [1, 2, 4, 5].contains(selectedTab) && !isProPlan
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            Color.manaBackground.ignoresSafeArea()

            VStack(spacing: 0) {
                // MARK: - Top Navigation Bar (Logo + Explore Customer View + Profile + Logout)
                HStack(spacing: 10) {
                    ManaLogoView(type: .horizontal, height: 30)

                    Spacer()

                    // Switch to Customer Explore View WITHOUT logging out
                    Button(action: onExplore) {
                        HStack(spacing: 4) {
                            Image(systemName: "globe")
                                .font(.system(size: 13, weight: .bold))
                            Text("Explore")
                                .font(.system(size: 12, weight: .bold))
                        }
                        .foregroundColor(.manaViolet)
                        .padding(.horizontal, 10)
                        .padding(.vertical, 6)
                        .background(Color.manaViolet.opacity(0.12))
                        .cornerRadius(16)
                    }

                    // Profile Icon Button
                    Button(action: { showProfileSheet = true }) {
                        Image(systemName: "person.crop.circle.fill")
                            .font(.system(size: 20, weight: .bold))
                            .foregroundColor(.manaViolet)
                            .padding(6)
                            .background(Color.manaViolet.opacity(0.12))
                            .clipShape(Circle())
                    }

                    // Direct Logout Button
                    Button(action: onLogout) {
                        Image(systemName: "rectangle.portrait.and.arrow.right")
                            .font(.system(size: 16, weight: .bold))
                            .foregroundColor(.red)
                            .padding(6)
                            .background(Color.red.opacity(0.1))
                            .clipShape(Circle())
                    }
                }
                .padding(.horizontal, 16)
                .padding(.top, 8)
                .padding(.bottom, 10)
                .background(Color.manaSurfaceDark)
                .overlay(
                    Rectangle()
                        .frame(height: 1)
                        .foregroundColor(Color.manaBorder),
                    alignment: .bottom
                )

                // Navigation Segment Picker
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(0..<tabs.count, id: \.self) { idx in
                            Button(action: { selectedTab = idx }) {
                                Text(tabs[idx])
                                    .font(.system(size: 13, weight: selectedTab == idx ? .bold : .semibold))
                                    .padding(.horizontal, 14)
                                    .padding(.vertical, 8)
                                    .background(selectedTab == idx ? Color.manaViolet : Color.manaSurfaceDark)
                                    .foregroundColor(selectedTab == idx ? .white : Color.manaTextSecondary)
                                    .cornerRadius(20)
                                    .overlay(
                                        RoundedRectangle(cornerRadius: 20)
                                            .stroke(selectedTab == idx ? Color.manaViolet : Color.manaBorder, lineWidth: 1)
                                    )
                            }
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                }
                .background(Color.manaBackground)

                // Tab Content Scroll Area
                ScrollView(showsIndicators: false) {
                    VStack(spacing: 16) {
                        // Pending Approval / Payment Required Top Banner
                        if isPendingApproval && selectedTab != 7 {
                            PendingApprovalBannerCard(
                                businessName: userProfile?.businessName ?? "Your Business",
                                hasPaid: hasPaidForPending,
                                onOpenBilling: { selectedTab = 7 }
                            )
                        }

                        if isCurrentTabProLocked {
                            ProLockedModuleCard(
                                hasPaidForPending: hasPaidForPending,
                                onOpenBilling: { selectedTab = 7 }
                            )
                        } else if selectedTab == 0 {
                            OverviewSection(
                                user: userProfile,
                                leads: leads,
                                isProPlan: isProPlan,
                                hasLetsTrackAddon: hasLetsTrackAddon,
                                isPendingApproval: isPendingApproval,
                                onSelectTab: { idx in selectedTab = idx }
                            )
                        } else if selectedTab == 1 {
                            BusinessQuickBookingsSection()
                        } else if selectedTab == 2 {
                            LeadManagementView(leads: $leads)
                        } else if selectedTab == 3 {
                            ProductsAndServicesView()
                        } else if selectedTab == 4 {
                            ReviewManagementView()
                        } else if selectedTab == 5 {
                            WebsiteBuilderView()
                        } else if selectedTab == 6 {
                            LocationsView()
                        } else if selectedTab == 7 {
                            BillingPackagesSection(
                                businessName: userProfile?.businessName ?? "Your Business",
                                businessStatus: businessStatus,
                                approvalStatus: approvalStatus,
                                paymentMode: paymentMode,
                                subscriptionTier: subscriptionTier,
                                autopayStatus: autopayStatus,
                                nextBillingAt: nextBillingAt,
                                monthlyAmountInr: monthlyAmountInr,
                                hasLetsTrackAddon: hasLetsTrackAddon,
                                transactions: transactions,
                                onRefresh: { fetchBillingAndApprovalState() }
                            )
                        } else {
                            ReferralSection(user: userProfile)
                        }

                        // Bottom Spacing for Floating Tab Bar
                        Spacer().frame(height: 88)
                    }
                    .padding(.horizontal, 16)
                    .padding(.top, 8)
                }
            }

            // MARK: - Bottom Navigation Bar (Center Action = Quick Bookings ⚡)
            VStack(spacing: 4) {
                Button(action: { showOptionsDrawerSheet = true }) {
                    HStack(spacing: 4) {
                        Capsule()
                            .fill(Color.manaViolet.opacity(0.8))
                            .frame(width: 32, height: 4)
                    }
                    .padding(.top, 6)
                }

                HStack(spacing: 0) {
                    // Tab 0: Overview
                    Button(action: { selectedTab = 0 }) {
                        VStack(spacing: 4) {
                            Image(systemName: "chart.pie.fill")
                                .font(.system(size: 18))
                            Text("Overview")
                                .font(.system(size: 10, weight: selectedTab == 0 ? .bold : .semibold))
                        }
                        .foregroundColor(selectedTab == 0 ? .manaViolet : .manaTextSecondary)
                        .frame(maxWidth: .infinity)
                    }

                    // Tab 2: Leads (LMS)
                    Button(action: { selectedTab = 2 }) {
                        VStack(spacing: 4) {
                            Image(systemName: "person.2.fill")
                                .font(.system(size: 18))
                            Text("Leads")
                                .font(.system(size: 10, weight: selectedTab == 2 ? .bold : .semibold))
                        }
                        .foregroundColor(selectedTab == 2 ? .manaViolet : .manaTextSecondary)
                        .frame(maxWidth: .infinity)
                    }

                    // Center Floating Action: Quick Bookings (Tab 1)
                    Button(action: { selectedTab = 1 }) {
                        ZStack {
                            Circle()
                                .fill(LinearGradient(colors: [Color.manaViolet, Color.manaTeal], startPoint: .topLeading, endPoint: .bottomTrailing))
                                .frame(width: 50, height: 50)
                                .shadow(color: Color.manaViolet.opacity(0.35), radius: 6, y: 3)
                            Image(systemName: "bolt.fill")
                                .font(.system(size: 20, weight: .bold))
                                .foregroundColor(.white)
                        }
                    }
                    .offset(y: -10)
                    .frame(maxWidth: .infinity)

                    // Tab 4: Reviews & QR
                    Button(action: { selectedTab = 4 }) {
                        VStack(spacing: 4) {
                            Image(systemName: "qrcode.viewfinder")
                                .font(.system(size: 18))
                            Text("Reviews")
                                .font(.system(size: 10, weight: selectedTab == 4 ? .bold : .semibold))
                        }
                        .foregroundColor(selectedTab == 4 ? .manaViolet : .manaTextSecondary)
                        .frame(maxWidth: .infinity)
                    }

                    // Tab 7: Billing & Plans
                    Button(action: { selectedTab = 7 }) {
                        VStack(spacing: 4) {
                            Image(systemName: "creditcard.fill")
                                .font(.system(size: 18))
                            Text("Billing")
                                .font(.system(size: 10, weight: selectedTab == 7 ? .bold : .semibold))
                        }
                        .foregroundColor(selectedTab == 7 ? .manaViolet : .manaTextSecondary)
                        .frame(maxWidth: .infinity)
                    }
                }
                .padding(.horizontal, 8)
                .padding(.bottom, 16)
            }
            .background(Color.manaSurfaceDark.ignoresSafeArea(edges: .bottom))
            .overlay(
                Rectangle()
                    .frame(height: 1)
                    .foregroundColor(Color.manaBorder),
                alignment: .top
            )
            .gesture(
                DragGesture(minimumDistance: 15)
                    .onEnded { value in
                        if value.translation.height < -20 {
                            showOptionsDrawerSheet = true
                        }
                    }
            )
        }
        .onAppear {
            if UserDefaults.standard.bool(forKey: "openBillingAfterOnboarding") {
                selectedTab = 7
                UserDefaults.standard.set(false, forKey: "openBillingAfterOnboarding")
            }
            fetchAuthenticatedUser()
            fetchBillingAndApprovalState()
        }
        .sheet(isPresented: $showOptionsDrawerSheet) {
            BusinessOwnerMenuSheet(
                userProfile: userProfile,
                selectedTab: $selectedTab,
                onClose: { showOptionsDrawerSheet = false }
            )
        }
        .sheet(isPresented: $showProfileSheet) {
            VStack(spacing: 18) {
                Capsule()
                    .fill(Color.gray.opacity(0.3))
                    .frame(width: 40, height: 5)
                    .padding(.top, 10)

                HStack(spacing: 14) {
                    Image(systemName: "person.crop.circle.fill")
                        .font(.system(size: 48))
                        .foregroundColor(.manaViolet)

                    VStack(alignment: .leading, spacing: 4) {
                        Text(userProfile?.businessName ?? userProfile?.name ?? "ManaCity Owner")
                            .font(.system(size: 17, weight: .bold))
                            .foregroundColor(.manaTextPrimary)
                        Text(userProfile?.email ?? "Verified Owner")
                            .font(.system(size: 13))
                            .foregroundColor(.manaTextSecondary)
                        StatusBadge(status: isProPlan ? (hasLetsTrackAddon ? "PRO + LETSTRACK" : "STANDARD PRO") : "PENDING PLAN")
                    }
                    Spacer()
                }
                .padding(16)
                .background(Color.manaSurfaceDark)
                .cornerRadius(16)
                .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.manaBorder, lineWidth: 1))

                Button(action: {
                    showProfileSheet = false
                    GoogleSignInManager.shared.switchAccount { result in
                        if case .success(let idToken) = result {
                            performSocialLogin(token: idToken)
                        }
                    }
                }) {
                    HStack {
                        Image(systemName: "arrow.triangle.2.circlepath.circle.fill")
                            .font(.system(size: 20))
                            .foregroundColor(.manaViolet)
                        VStack(alignment: .leading, spacing: 2) {
                            Text("Switch Google Account")
                                .font(.system(size: 15, weight: .bold))
                                .foregroundColor(.manaTextPrimary)
                            Text("Sign in with another Business Gmail account")
                                .font(.system(size: 11))
                                .foregroundColor(.manaTextSecondary)
                        }
                        Spacer()
                        Image(systemName: "chevron.right")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundColor(.manaTextSecondary)
                    }
                    .padding(14)
                    .background(Color.white)
                    .cornerRadius(12)
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.manaBorder, lineWidth: 1.5))
                }

                Button(action: {
                    showProfileSheet = false
                    showOnboardingWizard = true
                }) {
                    HStack {
                        Image(systemName: "wand.and.stars")
                            .font(.system(size: 18))
                            .foregroundColor(.manaViolet)
                        Text("Edit Business Profile / Onboarding")
                            .font(.system(size: 14, weight: .bold))
                            .foregroundColor(.manaTextPrimary)
                        Spacer()
                        Image(systemName: "chevron.right")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundColor(.manaTextSecondary)
                    }
                    .padding(14)
                    .background(Color.manaSurfaceDark)
                    .cornerRadius(12)
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.manaBorder, lineWidth: 1))
                }

                HStack(spacing: 12) {
                    Button(action: { showProfileSheet = false; showPrivacyModal = true }) {
                        Text("Privacy Policy")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundColor(.manaTextSecondary)
                    }
                    Text("•").foregroundColor(.manaTextSecondary)
                    Button(action: { showProfileSheet = false; showTermsModal = true }) {
                        Text("Terms")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundColor(.manaTextSecondary)
                    }
                    Text("•").foregroundColor(.manaTextSecondary)
                    Button(action: { showProfileSheet = false; showDeleteAccountModal = true }) {
                        Text("Delete Account")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundColor(.red)
                    }
                }
                .padding(.vertical, 4)

                Button(action: {
                    showProfileSheet = false
                    onLogout()
                }) {
                    HStack {
                        Image(systemName: "rectangle.portrait.and.arrow.right.fill")
                            .font(.system(size: 18))
                            .foregroundColor(.red)
                        Text("Sign Out of ManaCity")
                            .font(.system(size: 15, weight: .bold))
                            .foregroundColor(.red)
                        Spacer()
                    }
                    .padding(14)
                    .background(Color.red.opacity(0.08))
                    .cornerRadius(12)
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.red.opacity(0.2), lineWidth: 1))
                }

                Spacer()
            }
            .padding(.horizontal, 20)
            .background(Color.manaBackground.ignoresSafeArea())
        }
        .sheet(isPresented: $showOnboardingWizard) {
            OnboardingWizardView(
                onComplete: {
                    showOnboardingWizard = false
                    fetchBillingAndApprovalState()
                    if UserDefaults.standard.bool(forKey: "openBillingAfterOnboarding") {
                        selectedTab = 7
                        UserDefaults.standard.set(false, forKey: "openBillingAfterOnboarding")
                    }
                },
                onCancel: { showOnboardingWizard = false }
            )
        }
        .sheet(isPresented: $showPrivacyModal) {
            PrivacyAndTermsView(mode: .privacy, onClose: { showPrivacyModal = false })
        }
        .sheet(isPresented: $showTermsModal) {
            PrivacyAndTermsView(mode: .terms, onClose: { showTermsModal = false })
        }
        .sheet(isPresented: $showDeleteAccountModal) {
            PrivacyAndTermsView(mode: .deleteAccount, onClose: { showDeleteAccountModal = false })
        }
    }

    private func fetchAuthenticatedUser() {
        guard let token = UserDefaults.standard.string(forKey: "userToken") else { return }
        guard let url = URL(string: "https://manacity.in/api/auth/me") else { return }

        var req = URLRequest(url: url)
        req.httpMethod = "GET"
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        URLSession.shared.dataTask(with: req) { data, _, _ in
            DispatchQueue.main.async {
                self.isLoadingProfile = false
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let userData = json["user"] as? [String: Any] else { return }

                self.userProfile = UserProfileData(
                    id: userData["id"] as? String,
                    email: userData["email"] as? String,
                    name: userData["name"] as? String,
                    role: userData["role"] as? String,
                    profilePicture: userData["profilePicture"] as? String,
                    businessName: userData["businessName"] as? String
                )
                if let bg = userData["businessGroup"] as? [String: Any], let bgId = bg["id"] as? String {
                    self.businessGroupId = bgId
                    UserDefaults.standard.set(bgId, forKey: "businessGroupId")
                    self.fetchLiveLeads(businessGroupId: bgId)
                }
            }
        }.resume()
    }

    private func fetchBillingAndApprovalState() {
        guard let token = UserDefaults.standard.string(forKey: "userToken"),
              let url = URL(string: "https://manacity.in/api/payments/my-history") else { return }

        var req = URLRequest(url: url)
        req.httpMethod = "GET"
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        URLSession.shared.dataTask(with: req) { data, _, _ in
            DispatchQueue.main.async {
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }

                if let bg = json["businessGroup"] as? [String: Any] {
                    if let bgId = bg["id"] as? String {
                        self.businessGroupId = bgId
                        UserDefaults.standard.set(bgId, forKey: "businessGroupId")
                        if self.leads.isEmpty {
                            self.fetchLiveLeads(businessGroupId: bgId)
                        }
                    }
                    self.businessStatus = bg["status"] as? String ?? "LIVE"
                    self.approvalStatus = bg["approvalStatus"] as? String ?? "APPROVED"
                    self.paymentMode = bg["paymentMode"] as? String ?? "BYPASSED"
                    self.selectedPlanKey = bg["selectedPlanKey"] as? String
                    self.hasLetsTrackAddon = bg["hasLetsTrackAddon"] as? Bool ?? false
                }

                if let sub = json["subscription"] as? [String: Any] {
                    self.subscriptionTier = sub["tier"] as? String ?? "FREE"
                    self.subscriptionStatus = sub["status"] as? String ?? "ACTIVE"
                    self.autopayStatus = sub["autopayStatus"] as? String
                    self.nextBillingAt = sub["nextBillingAt"] as? String
                    self.monthlyAmountInr = sub["monthlyAmountInr"] as? Double ?? 0
                    if let subLt = sub["hasLetsTrack"] as? Bool, subLt {
                        self.hasLetsTrackAddon = true
                    }
                }

                if let txArr = json["transactions"] as? [[String: Any]] {
                    self.transactions = txArr.map { t in
                        BillingTransactionItem(
                            id: t["id"] as? String ?? UUID().uuidString,
                            planTitle: t["planTitle"] as? String ?? (t["planKey"] as? String ?? "ManaCity Plan"),
                            amountPaidInr: t["amountPaidInr"] as? Double ?? 0,
                            monthlyAmountInr: t["monthlyAmountInr"] as? Double ?? 0,
                            status: t["status"] as? String ?? "CREATED",
                            invoiceNumber: t["invoiceNumber"] as? String,
                            createdAt: t["createdAt"] as? String ?? ""
                        )
                    }
                }
            }
        }.resume()
    }

    private func fetchLiveLeads(businessGroupId: String) {
        guard !businessGroupId.isEmpty,
              let token = UserDefaults.standard.string(forKey: "userToken"),
              let url = URL(string: "https://manacity.in/api/phase1/lead/dashboard/\(businessGroupId)") else { return }

        var req = URLRequest(url: url)
        req.httpMethod = "GET"
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        URLSession.shared.dataTask(with: req) { data, _, _ in
            DispatchQueue.main.async {
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      let rawLeads = json["leads"] as? [[String: Any]] else { return }

                self.leads = rawLeads.map { l in
                    Lead(
                        id: l["id"] as? String ?? UUID().uuidString,
                        name: l["contactName"] as? String ?? "Customer Inquiry",
                        phone: l["contactPhone"] as? String ?? "",
                        source: l["channel"] as? String ?? "DIRECTORY",
                        status: l["status"] as? String ?? "NEW",
                        notes: l["message"] as? String ?? "",
                        createdAt: l["createdAt"] as? String ?? ""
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
        let body: [String: Any] = ["idToken": token, "portal": "BUSINESS"]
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

                self.userProfile = UserProfileData(
                    id: userObj["id"] as? String,
                    email: userObj["email"] as? String,
                    name: userObj["name"] as? String,
                    role: role,
                    profilePicture: userObj["profilePicture"] as? String,
                    businessName: userObj["businessName"] as? String
                )
                self.fetchBillingAndApprovalState()
            }
        }.resume()
    }
}

// MARK: - Pending Approval / Payment Required Banner
struct PendingApprovalBannerCard: View {
    let businessName: String
    let hasPaid: Bool
    let onOpenBilling: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top, spacing: 10) {
                Image(systemName: hasPaid ? "clock.badge.checkmark.fill" : "creditcard.trianglebadge.exclamationmark")
                    .font(.system(size: 20))
                    .foregroundColor(hasPaid ? .manaEmerald : .orange)
                VStack(alignment: .leading, spacing: 4) {
                    Text(hasPaid ? "Payment Received — Pending Super Admin Approval" : "Action Required: Activate Your Package to Go Live")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundColor(hasPaid ? .manaEmerald : .orange)
                    Text(
                        hasPaid
                            ? "\"\(businessName)\" is queued for Super Admin verification. It will appear publicly as soon as approved."
                            : "\"\(businessName)\" is currently hidden from public search. Choose your ₹3,000 Standard Pro or ₹6,000 Pro + LetsTrack package to submit for approval."
                    )
                    .font(.system(size: 12))
                    .foregroundColor(.manaTextSecondary)
                }
            }

            if !hasPaid {
                Button(action: onOpenBilling) {
                    Text("Choose Package & Activate AutoPay →")
                        .font(.system(size: 12, weight: .bold))
                        .foregroundColor(.white)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .background(Color.orange)
                        .cornerRadius(10)
                }
            }
        }
        .padding(14)
        .background((hasPaid ? Color.manaEmerald : Color.orange).opacity(0.12))
        .cornerRadius(14)
        .overlay(RoundedRectangle(cornerRadius: 14).stroke((hasPaid ? Color.manaEmerald : Color.orange).opacity(0.45), lineWidth: 1.5))
    }
}

// MARK: - Pro Feature Gate Card
struct ProLockedModuleCard: View {
    let hasPaidForPending: Bool
    let onOpenBilling: () -> Void

    var body: some View {
        VStack(spacing: 14) {
            Image(systemName: hasPaidForPending ? "hourglass.circle.fill" : "lock.shield.fill")
                .font(.system(size: 42))
                .foregroundColor(.manaEmerald)

            Text(hasPaidForPending ? "Awaiting Super Admin Approval" : "Activate Your ManaCity Pro Package")
                .font(.system(size: 18, weight: .black))
                .foregroundColor(.manaTextPrimary)
                .multilineTextAlignment(.center)

            Text(
                hasPaidForPending
                    ? "Your payment is received. Quick Bookings, Leads CRM, Reviews & Website Builder unlock automatically once Super Admin approves your listing."
                    : "Activate ManaCity Standard Pro (₹3,000 + ₹499/mo AutoPay) or ManaCity Pro + LetsTrack (₹6,000 + ₹499/mo AutoPay) to unlock Click-to-Call, WhatsApp, Quick Bookings, Leads CRM, Reviews & Website Builder."
            )
            .font(.system(size: 13))
            .foregroundColor(.manaTextSecondary)
            .multilineTextAlignment(.center)

            Button(action: onOpenBilling) {
                Text(hasPaidForPending ? "View Payment & Approval Status →" : "View ₹3,000 & ₹6,000 Packages →")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundColor(.white)
                    .padding(.horizontal, 18)
                    .padding(.vertical, 12)
                    .background(Color.manaEmerald)
                    .cornerRadius(12)
            }
        }
        .padding(24)
        .frame(maxWidth: .infinity)
        .background(Color.manaSurfaceDark)
        .cornerRadius(18)
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Color.manaEmerald.opacity(0.45), lineWidth: 1.5))
    }
}

// MARK: - Billing & AutoPay Packages Section (Tab 7)
struct BillingPackagesSection: View {
    let businessName: String
    let businessStatus: String
    let approvalStatus: String
    let paymentMode: String
    let subscriptionTier: String
    let autopayStatus: String?
    let nextBillingAt: String?
    let monthlyAmountInr: Double
    let hasLetsTrackAddon: Bool
    let transactions: [BillingTransactionItem]
    let onRefresh: () -> Void

    @Environment(\.openURL) private var openURL
    @State private var plans: [BillingPlanItem] = []
    @State private var razorpayMode: String = "LIVE"
    @State private var isLoadingPlans: Bool = false

    private var isPro: Bool {
        subscriptionTier.uppercased() != "FREE"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            // Current Subscription Summary Card
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    VStack(alignment: .leading, spacing: 3) {
                        Text("CURRENT MANACITY PACKAGE")
                            .font(.system(size: 10, weight: .black))
                            .foregroundColor(.manaTextSecondary)
                            .tracking(0.5)
                        Text(isPro ? (hasLetsTrackAddon ? "ManaCity Pro + LetsTrack" : "ManaCity Standard Pro") : "Activation Pending")
                            .font(.system(size: 19, weight: .black))
                            .foregroundColor(.manaTextPrimary)
                    }
                    Spacer()
                    Button(action: onRefresh) {
                        Image(systemName: "arrow.clockwise")
                            .font(.system(size: 14, weight: .bold))
                            .foregroundColor(.manaViolet)
                            .padding(8)
                            .background(Color.manaViolet.opacity(0.12))
                            .clipShape(Circle())
                    }
                }

                HStack(spacing: 8) {
                    StatusBadge(status: businessStatus == "LIVE" ? "LIVE" : "PENDING APPROVAL")
                    if let ap = autopayStatus, !ap.isEmpty {
                        StatusBadge(status: "AUTOPAY \(ap)")
                    }
                    if hasLetsTrackAddon {
                        StatusBadge(status: "LETSTRACK ON")
                    }
                }

                if let nextDate = nextBillingAt, !nextDate.isEmpty, monthlyAmountInr > 0 {
                    Text("Next AutoPay (₹\(Int(monthlyAmountInr))/mo): \(String(nextDate.prefix(10)))")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundColor(.manaTeal)
                }
            }
            .padding(16)
            .background(Color.manaSurfaceDark)
            .cornerRadius(16)
            .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.manaEmerald.opacity(0.4), lineWidth: 1.5))

            // 2 AutoPay Packages Header
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("ManaCity AutoPay Packages")
                        .font(.system(size: 17, weight: .black))
                        .foregroundColor(.manaTextPrimary)
                    Text("Pay one-time onboarding today — ₹499/mo AutoPay begins next month on the same date.")
                        .font(.system(size: 11))
                        .foregroundColor(.manaTextSecondary)
                }
                Spacer()
                Text("Razorpay \(razorpayMode)")
                    .font(.system(size: 10, weight: .bold))
                    .foregroundColor(.manaViolet)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(Color.manaViolet.opacity(0.12))
                    .cornerRadius(8)
            }

            if isLoadingPlans {
                ProgressView("Loading live packages...")
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 20)
            } else {
                ForEach(plans) { plan in
                    let isLt = plan.planKey == "PRO_LETSTRACK"
                    VStack(alignment: .leading, spacing: 12) {
                        HStack {
                            Text(isLt ? "PACKAGE 2 • INCLUDES LETSTRACK" : "PACKAGE 1 • STANDARD PRO")
                                .font(.system(size: 10, weight: .black))
                                .foregroundColor(isLt ? .manaEmerald : .manaViolet)
                                .padding(.horizontal, 8)
                                .padding(.vertical, 4)
                                .background((isLt ? Color.manaEmerald : Color.manaViolet).opacity(0.14))
                                .cornerRadius(8)
                            Spacer()
                        }

                        Text(plan.title)
                            .font(.system(size: 17, weight: .black))
                            .foregroundColor(.manaTextPrimary)

                        if !plan.description.isEmpty {
                            Text(plan.description)
                                .font(.system(size: 12))
                                .foregroundColor(.manaTextSecondary)
                        }

                        VStack(spacing: 6) {
                            HStack {
                                Text("One-Time Onboarding Fee (Today)")
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaTextSecondary)
                                Spacer()
                                Text("₹\(Int(plan.onboardingFeeInr))")
                                    .font(.system(size: 18, weight: .black))
                                    .foregroundColor(.manaTextPrimary)
                            }
                            HStack {
                                Text("Monthly AutoPay (Starts Next Month)")
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaTextSecondary)
                                Spacer()
                                Text("₹\(Int(plan.monthlyPriceInr))/mo")
                                    .font(.system(size: 14, weight: .bold))
                                    .foregroundColor(.manaEmerald)
                            }
                        }
                        .padding(12)
                        .background(Color.manaBackground)
                        .cornerRadius(12)

                        VStack(alignment: .leading, spacing: 6) {
                            ForEach(plan.features.prefix(6), id: \.self) { feat in
                                HStack(alignment: .top, spacing: 6) {
                                    Image(systemName: "checkmark.circle.fill")
                                        .font(.system(size: 12))
                                        .foregroundColor(isLt ? .manaEmerald : .manaViolet)
                                    Text(feat)
                                        .font(.system(size: 12))
                                        .foregroundColor(.manaTextPrimary)
                                }
                            }
                        }

                        Button(action: {
                            if let url = URL(string: "https://manacity.in/billing") {
                                openURL(url)
                            }
                        }) {
                            HStack {
                                Image(systemName: "lock.fill")
                                    .font(.system(size: 12))
                                Text("Activate ₹\(Int(plan.onboardingFeeInr)) + ₹\(Int(plan.monthlyPriceInr))/mo on Web →")
                                    .font(.system(size: 13, weight: .bold))
                            }
                            .foregroundColor(.white)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(isLt ? Color.manaEmerald : Color.manaViolet)
                            .cornerRadius(10)
                        }
                    }
                    .padding(16)
                    .background(Color.manaSurfaceDark)
                    .cornerRadius(16)
                    .overlay(RoundedRectangle(cornerRadius: 16).stroke(isLt ? Color.manaEmerald : Color.manaBorder, lineWidth: isLt ? 2 : 1))
                }
            }

            // Recent Transactions / Invoices
            if !transactions.isEmpty {
                VStack(alignment: .leading, spacing: 10) {
                    Text("Payment History (\(transactions.count))")
                        .font(.system(size: 15, weight: .bold))
                        .foregroundColor(.manaTextPrimary)

                    ForEach(transactions) { tx in
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(tx.planTitle)
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundColor(.manaTextPrimary)
                                Text("\(tx.invoiceNumber ?? "Pending Invoice") • \(String(tx.createdAt.prefix(10)))")
                                    .font(.system(size: 11))
                                    .foregroundColor(.manaTextSecondary)
                            }
                            Spacer()
                            VStack(alignment: .trailing, spacing: 2) {
                                Text("₹\(Int(tx.amountPaidInr))")
                                    .font(.system(size: 14, weight: .black))
                                    .foregroundColor(.manaEmerald)
                                StatusBadge(status: tx.status)
                            }
                        }
                        .padding(12)
                        .background(Color.manaSurfaceDark)
                        .cornerRadius(12)
                        .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.manaBorder, lineWidth: 1))
                    }
                }
            }
        }
        .onAppear {
            fetchLivePlans()
        }
    }

    private func fetchLivePlans() {
        isLoadingPlans = true
        guard let url = URL(string: "https://manacity.in/api/payments/config") else {
            isLoadingPlans = false
            return
        }
        URLSession.shared.dataTask(with: url) { data, _, _ in
            DispatchQueue.main.async {
                self.isLoadingPlans = false
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
                self.razorpayMode = json["mode"] as? String ?? "LIVE"
                if let rawPlans = json["plans"] as? [[String: Any]] {
                    self.plans = rawPlans.map { p in
                        BillingPlanItem(
                            id: p["planKey"] as? String ?? UUID().uuidString,
                            planKey: p["planKey"] as? String ?? "PRO_STANDARD",
                            title: p["title"] as? String ?? "ManaCity Pro",
                            description: p["description"] as? String ?? "",
                            onboardingFeeInr: p["onboardingFeeInr"] as? Double ?? 3000,
                            monthlyPriceInr: p["priceInr"] as? Double ?? 499,
                            features: p["features"] as? [String] ?? []
                        )
                    }
                }
            }
        }.resume()
    }
}

// MARK: - Business Quick Service Bookings & Live Tracking Dispatch (Tab 1)
struct BusinessQuickBookingsSection: View {
    @Environment(\.openURL) private var openURL
    @State private var bookings: [BusinessQuickBookingItem] = []
    @State private var hasLiveTracking: Bool = false
    @State private var isLoading: Bool = true
    @State private var updatingId: String? = nil
    @State private var feedbackText: String? = nil

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 6) {
                        Image(systemName: "bolt.fill")
                            .foregroundColor(.orange)
                        Text("Quick Service Bookings")
                            .font(.system(size: 18, weight: .black))
                            .foregroundColor(.manaTextPrimary)
                    }
                    Text("Accept doorstep jobs, update arrival status & launch technician GPS tracking.")
                        .font(.system(size: 12))
                        .foregroundColor(.manaTextSecondary)
                }
                Spacer()
                Button(action: fetchBookings) {
                    Image(systemName: "arrow.clockwise")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundColor(.manaViolet)
                        .padding(8)
                        .background(Color.manaViolet.opacity(0.12))
                        .clipShape(Circle())
                }
            }
            .padding(14)
            .background(Color.manaSurfaceDark)
            .cornerRadius(14)
            .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.manaBorder, lineWidth: 1))

            if let fb = feedbackText {
                Text(fb)
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundColor(.manaEmerald)
                    .padding(10)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.manaEmerald.opacity(0.12))
                    .cornerRadius(10)
            }

            if isLoading {
                ProgressView("Loading Quick Service Bookings...")
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 30)
            } else if bookings.isEmpty {
                VStack(spacing: 8) {
                    Image(systemName: "bolt.slash.fill")
                        .font(.system(size: 34))
                        .foregroundColor(.manaTextSecondary)
                    Text("No doorstep Quick Service bookings yet")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundColor(.manaTextPrimary)
                    Text("Incoming instant service jobs assigned to your business will appear here.")
                        .font(.system(size: 12))
                        .foregroundColor(.manaTextSecondary)
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 32)
                .background(Color.manaSurfaceDark)
                .cornerRadius(14)
                .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.manaBorder, lineWidth: 1))
            } else {
                ForEach(bookings) { b in
                    VStack(alignment: .leading, spacing: 10) {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text("\(b.bookingCode) • \(b.serviceName)")
                                    .font(.system(size: 14, weight: .black))
                                    .foregroundColor(.manaTextPrimary)
                                Text("\(b.customerName) • \(b.scheduledSlot)")
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaTextSecondary)
                            }
                            Spacer()
                            StatusBadge(status: b.status)
                        }

                        if !b.address.isEmpty || !b.locality.isEmpty {
                            HStack(spacing: 5) {
                                Image(systemName: "mappin.and.ellipse")
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaViolet)
                                Text([b.locality, b.address].filter { !$0.isEmpty }.joined(separator: " — "))
                                    .font(.system(size: 12))
                                    .foregroundColor(.manaTextSecondary)
                                    .lineLimit(2)
                            }
                        }

                        if let otp = b.arrivalOtp, !otp.isEmpty {
                            Text("Customer Arrival OTP: \(otp)")
                                .font(.system(size: 12, weight: .bold))
                                .foregroundColor(.orange)
                        }

                        // Action Buttons Row
                        HStack(spacing: 8) {
                            if !b.customerPhone.isEmpty {
                                Button(action: {
                                    let digits = b.customerPhone.replacingOccurrences(of: " ", with: "")
                                    if let url = URL(string: "tel://\(digits)") { openURL(url) }
                                }) {
                                    HStack(spacing: 4) {
                                        Image(systemName: "phone.fill")
                                        Text("Call")
                                    }
                                    .font(.system(size: 12, weight: .bold))
                                    .foregroundColor(.white)
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(Color.blue)
                                    .cornerRadius(8)
                                }
                            }

                            if let techToken = b.techTrackingToken, !techToken.isEmpty, hasLiveTracking {
                                Button(action: {
                                    if let url = URL(string: "https://manacity.in/track/tech/\(techToken)") {
                                        openURL(url)
                                    }
                                }) {
                                    HStack(spacing: 4) {
                                        Image(systemName: "location.fill")
                                        Text("Live GPS")
                                    }
                                    .font(.system(size: 12, weight: .bold))
                                    .foregroundColor(.white)
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(Color.manaEmerald)
                                    .cornerRadius(8)
                                }
                            }

                            Spacer()

                            if let next = nextBookingStatus(for: b.status) {
                                Button(action: { updateStatus(booking: b, nextStatus: next.status) }) {
                                    Text(updatingId == b.id ? "Updating..." : next.label)
                                        .font(.system(size: 12, weight: .bold))
                                        .foregroundColor(.white)
                                        .padding(.horizontal, 12)
                                        .padding(.vertical, 8)
                                        .background(Color.manaViolet)
                                        .cornerRadius(8)
                                }
                                .disabled(updatingId == b.id)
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
        .onAppear {
            fetchBookings()
        }
    }

    private func nextBookingStatus(for status: String) -> (status: String, label: String)? {
        switch status.uppercased() {
        case "NEW", "DISPATCHED", "PENDING": return ("ACCEPTED", "Accept Job")
        case "ACCEPTED": return ("EN_ROUTE", "Start En Route")
        case "EN_ROUTE": return ("ARRIVED", "Mark Arrived")
        case "ARRIVED": return ("IN_PROGRESS", "Start Work")
        case "IN_PROGRESS": return ("COMPLETED", "Complete Job")
        default: return nil
        }
    }

    private func fetchBookings() {
        guard let token = UserDefaults.standard.string(forKey: "userToken"),
              let url = URL(string: "https://manacity.in/api/quick-bookings/business/my-bookings") else {
            isLoading = false
            return
        }
        isLoading = true
        var req = URLRequest(url: url)
        req.httpMethod = "GET"
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        URLSession.shared.dataTask(with: req) { data, _, _ in
            DispatchQueue.main.async {
                self.isLoading = false
                guard let data = data,
                      let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
                self.hasLiveTracking = json["hasLiveTracking"] as? Bool ?? false
                if let rawList = json["bookings"] as? [[String: Any]] {
                    self.bookings = rawList.map { b in
                        BusinessQuickBookingItem(
                            id: b["id"] as? String ?? UUID().uuidString,
                            bookingCode: b["bookingCode"] as? String ?? "QB",
                            serviceName: b["serviceName"] as? String ?? (b["categorySlug"] as? String ?? "Quick Service"),
                            customerName: b["customerName"] as? String ?? "Customer",
                            customerPhone: b["customerPhone"] as? String ?? "",
                            locality: b["locality"] as? String ?? "",
                            address: b["address"] as? String ?? "",
                            scheduledSlot: b["scheduledSlot"] as? String ?? "Today",
                            status: b["status"] as? String ?? "NEW",
                            arrivalOtp: b["arrivalOtp"] as? String,
                            technicianName: b["technicianName"] as? String ?? "",
                            technicianPhone: b["technicianPhone"] as? String ?? "",
                            techTrackingToken: b["techTrackingToken"] as? String,
                            estimatedTotalInr: b["estimatedTotalInr"] as? Double
                        )
                    }
                }
            }
        }.resume()
    }

    private func updateStatus(booking: BusinessQuickBookingItem, nextStatus: String) {
        guard let token = UserDefaults.standard.string(forKey: "userToken"),
              let url = URL(string: "https://manacity.in/api/quick-bookings/business/\(booking.id)/status") else { return }

        updatingId = booking.id
        var req = URLRequest(url: url)
        req.httpMethod = "PATCH"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        let body: [String: Any] = ["status": nextStatus]
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: req) { _, _, _ in
            DispatchQueue.main.async {
                self.updatingId = nil
                self.feedbackText = "Updated \(booking.bookingCode) to \(nextStatus)."
                self.fetchBookings()
            }
        }.resume()
    }
}

struct OverviewSection: View {
    let user: UserProfileData?
    let leads: [Lead]
    let isProPlan: Bool
    let hasLetsTrackAddon: Bool
    let isPendingApproval: Bool
    let onSelectTab: (Int) -> Void

    var convertedCount: Int {
        leads.filter { $0.status == "CONVERTED" }.count
    }

    var body: some View {
        VStack(spacing: 16) {
            // Welcome Banner Card
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Welcome back,")
                        .font(.system(size: 13))
                        .foregroundColor(.manaTextSecondary)
                    Text(user?.businessName ?? user?.name ?? "Business Owner")
                        .font(.system(size: 18, weight: .black))
                        .foregroundColor(.manaTextPrimary)
                    Text(user?.email ?? "")
                        .font(.system(size: 11))
                        .foregroundColor(.manaTeal)
                }
                Spacer()
                StatusBadge(status: isPendingApproval ? "PENDING APPROVAL" : (isProPlan ? (hasLetsTrackAddon ? "PRO + LETSTRACK" : "STANDARD PRO") : "PLAN PENDING"))
            }
            .padding(16)
            .background(Color.manaSurfaceDark)
            .cornerRadius(16)
            .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.manaBorder, lineWidth: 1))

            // Real Live Metrics Cards
            HStack(spacing: 12) {
                StatCard(title: "Total Customer Leads", value: "\(leads.count)", change: leads.isEmpty ? "No leads yet" : "Live LMS", color: .manaViolet)
                StatCard(title: "Converted Deals", value: "\(convertedCount)", change: leads.isEmpty ? "0% Rate" : "\(Int(Double(convertedCount)/Double(max(1, leads.count))*100))% Rate", color: .manaEmerald)
            }

            // Quick Business Management Actions (Exact Matching Tab Indices)
            VStack(alignment: .leading, spacing: 12) {
                Text("Business Management Options")
                    .font(.system(size: 15, weight: .bold))
                    .foregroundColor(.manaTextPrimary)

                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                    OverviewOptionCard(
                        title: "Quick Bookings",
                        subtitle: "Accept doorstep jobs & live GPS",
                        icon: "bolt.fill",
                        color: .orange,
                        badge: "Instant",
                        action: { onSelectTab(1) }
                    )

                    OverviewOptionCard(
                        title: "Leads (LMS)",
                        subtitle: "Track customer quote requests",
                        icon: "person.2.fill",
                        color: .manaViolet,
                        badge: "\(leads.count) Leads",
                        action: { onSelectTab(2) }
                    )

                    OverviewOptionCard(
                        title: "Catalog & Pricing",
                        subtitle: "Price or Enquire quote offerings",
                        icon: "square.grid.3x3.fill",
                        color: .blue,
                        badge: "Catalog",
                        action: { onSelectTab(3) }
                    )

                    OverviewOptionCard(
                        title: "Reviews & QR Stand",
                        subtitle: "Google review poster & feedback",
                        icon: "star.bubble.fill",
                        color: .manaAmber,
                        badge: "QR Stand",
                        action: { onSelectTab(4) }
                    )

                    OverviewOptionCard(
                        title: "Website Builder",
                        subtitle: "Storefront theme & sections",
                        icon: "globe",
                        color: .teal,
                        badge: "Storefront",
                        action: { onSelectTab(5) }
                    )

                    OverviewOptionCard(
                        title: "Billing & AutoPay",
                        subtitle: "₹3,000 / ₹6,000 Pro packages",
                        icon: "creditcard.fill",
                        color: .manaEmerald,
                        badge: isProPlan ? "Active" : "Activate",
                        action: { onSelectTab(7) }
                    )
                }
            }
        }
    }
}

struct OverviewOptionCard: View {
    let title: String
    let subtitle: String
    let icon: String
    let color: Color
    let badge: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    ZStack {
                        Circle()
                            .fill(color.opacity(0.12))
                            .frame(width: 36, height: 36)
                        Image(systemName: icon)
                            .font(.system(size: 16))
                            .foregroundColor(color)
                    }
                    Spacer()
                    Text(badge)
                        .font(.system(size: 9, weight: .bold))
                        .foregroundColor(color)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(color.opacity(0.12))
                        .cornerRadius(6)
                }

                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                        .font(.system(size: 13, weight: .bold))
                        .foregroundColor(.manaTextPrimary)
                    Text(subtitle)
                        .font(.system(size: 10))
                        .foregroundColor(.manaTextSecondary)
                        .lineLimit(2)
                }
            }
            .padding(12)
            .background(Color.manaSurfaceDark)
            .cornerRadius(14)
            .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.manaBorder, lineWidth: 1))
        }
    }
}

struct StatCard: View {
    let title: String
    let value: String
    let change: String
    let color: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title)
                .font(.system(size: 12, weight: .semibold))
                .foregroundColor(.manaTextSecondary)
            Text(value)
                .font(.system(size: 22, weight: .bold))
                .foregroundColor(.manaTextPrimary)
            Text(change)
                .font(.system(size: 11, weight: .semibold))
                .foregroundColor(color)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(Color.manaSurfaceDark)
        .cornerRadius(14)
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.manaBorder, lineWidth: 1))
    }
}

struct ReferralSection: View {
    let user: UserProfileData?

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            VStack(alignment: .leading, spacing: 8) {
                Text("Refer & Earn Program")
                    .font(.system(size: 18, weight: .bold))
                    .foregroundColor(.manaTextPrimary)
                Text("Earn ₹500 for every business that joins using your referral link.")
                    .font(.system(size: 13))
                    .foregroundColor(.manaTextSecondary)
                Text("https://manacity.in/list-your-business?ref=\(user?.id ?? "PRO500")")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundColor(.manaTeal)
            }
            .padding(16)
            .background(Color.manaSurfaceDark)
            .cornerRadius(16)
            .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.manaBorder, lineWidth: 1))
        }
    }
}

// MARK: - Business Owner Swipe-Up Navigation Drawer Sheet
struct BusinessOwnerMenuSheet: View {
    let userProfile: UserProfileData?
    @Binding var selectedTab: Int
    let onClose: () -> Void

    let options: [(title: String, subtitle: String, icon: String, tabIdx: Int, color: Color, badge: String)] = [
        ("Overview & Analytics", "Real-time metrics & status", "chart.pie.fill", 0, .manaViolet, "DASHBOARD"),
        ("Quick Bookings", "Instant doorstep jobs & live GPS", "bolt.fill", 1, .orange, "INSTANT"),
        ("Lead Management (LMS)", "Track customer quote inquiries", "person.2.fill", 2, .blue, "LMS PRO"),
        ("Products & Services", "Catalog, fixed price & quote mode", "square.grid.3x3.fill", 3, .manaAmber, "CATALOG"),
        ("Reviews & QR Scanners", "Google Review QR stands & filter", "qrcode.viewfinder", 4, .orange, "QR STANDS"),
        ("Website Builder", "Custom storefront & section editor", "globe", 5, .manaTeal, "STOREFRONT"),
        ("Store Locations", "Manage Tirupati business branches", "building.2.fill", 6, .purple, "BRANCHES"),
        ("Billing & AutoPay Plans", "₹3,000 & ₹6,000 Pro packages", "creditcard.fill", 7, .manaEmerald, "AUTOPAY"),
        ("Referral Program", "Earn ₹500 per business referral", "gift.fill", 8, .pink, "EARN ₹500")
    ]

    var body: some View {
        VStack(spacing: 16) {
            Capsule().fill(Color.gray.opacity(0.4)).frame(width: 40, height: 5).padding(.top, 10)

            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Business Management Options")
                        .font(.system(size: 18, weight: .bold))
                        .foregroundColor(.manaTextPrimary)
                    Text(userProfile?.businessName ?? userProfile?.name ?? "Business Owner Console")
                        .font(.system(size: 12))
                        .foregroundColor(.manaTeal)
                }
                Spacer()
                Button(action: onClose) {
                    Image(systemName: "xmark.circle.fill")
                        .font(.system(size: 22))
                        .foregroundColor(.manaTextSecondary)
                }
            }
            .padding(.horizontal, 16)

            ScrollView(showsIndicators: false) {
                VStack(spacing: 10) {
                    ForEach(options, id: \.tabIdx) { opt in
                        Button(action: {
                            selectedTab = opt.tabIdx
                            onClose()
                        }) {
                            HStack(spacing: 12) {
                                ZStack {
                                    Circle()
                                        .fill(opt.color.opacity(0.15))
                                        .frame(width: 40, height: 40)
                                    Image(systemName: opt.icon)
                                        .font(.system(size: 18))
                                        .foregroundColor(opt.color)
                                }

                                VStack(alignment: .leading, spacing: 2) {
                                    Text(opt.title)
                                        .font(.system(size: 14, weight: .bold))
                                        .foregroundColor(.manaTextPrimary)
                                    Text(opt.subtitle)
                                        .font(.system(size: 11))
                                        .foregroundColor(.manaTextSecondary)
                                }

                                Spacer()

                                Text(opt.badge)
                                    .font(.system(size: 9, weight: .black))
                                    .foregroundColor(opt.color)
                                    .padding(.horizontal, 8)
                                    .padding(.vertical, 3)
                                    .background(opt.color.opacity(0.12))
                                    .cornerRadius(6)

                                Image(systemName: "chevron.right")
                                    .font(.system(size: 12, weight: .bold))
                                    .foregroundColor(.manaTextSecondary)
                            }
                            .padding(12)
                            .background(selectedTab == opt.tabIdx ? Color.manaViolet.opacity(0.15) : Color.manaSurfaceDark)
                            .cornerRadius(14)
                            .overlay(
                                RoundedRectangle(cornerRadius: 14)
                                    .stroke(selectedTab == opt.tabIdx ? Color.manaViolet : Color.manaBorder, lineWidth: 1)
                            )
                        }
                    }
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 20)
            }
        }
        .background(Color.manaBackground.ignoresSafeArea())
    }
}
