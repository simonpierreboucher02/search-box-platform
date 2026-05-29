# Keycloak
## 7. Authentication Flows, MFA & Custom SPIs

Keycloak's authentication is fully configurable through **authentication flows**. This chapter explains the flow model, shows how to enforce **multi-factor authentication (MFA)** with OTP and WebAuthn, configures conditional and step-up authentication, and introduces extending Keycloak with custom **SPIs**.

### The Flow Model

An **authentication flow** is an ordered tree of **executions** (authenticators) and **sub-flows**. Each execution carries a **requirement**:

| Requirement | Behavior |
|-------------|----------|
| **Required** | Must succeed for the flow to pass. |
| **Alternative** | Any one alternative at the same level satisfies that level. |
| **Conditional** | Sub-flow runs only if its conditions evaluate true. |
| **Disabled** | Skipped. |

Keycloak ships built-in flows that you should **copy** before editing (built-ins are protected): `browser`, `direct grant`, `registration`, `reset credentials`, and `first broker login`. The **browser** flow drives interactive login and is where MFA is added.

```bash
# Duplicate the browser flow so it can be customized
bin/kcadm.sh create authentication/flows/browser/copy -r acme \
  -s newName="browser-mfa"
```

### Adding OTP (TOTP) as a Second Factor

**OTP** uses time-based one-time passwords (TOTP, RFC 6238) from apps like Google Authenticator or FreeOTP. In the browser flow, the **OTP Form** execution sits inside the `Browser - Conditional OTP` sub-flow. Setting it to **Required** forces every user to use OTP; users without OTP configured are prompted to enroll via the `CONFIGURE_TOTP` required action.

Realm OTP policy controls the algorithm and parameters:

```bash
bin/kcadm.sh update realms/acme \
  -s otpPolicyType=totp \
  -s otpPolicyAlgorithm=HmacSHA256 \
  -s otpPolicyDigits=6 \
  -s otpPolicyPeriod=30 \
  -s otpPolicyLookAheadWindow=1
```

### WebAuthn and Passkeys

**WebAuthn** provides phishing-resistant authentication using hardware security keys (YubiKey, Titan) or platform authenticators (Touch ID, Windows Hello, Android biometrics). Keycloak supports WebAuthn both as a **second factor** and as a **passwordless / passkey** primary factor.

- **WebAuthn Authenticator**: second factor after password.
- **WebAuthn Passwordless Authenticator**: standalone passwordless login (passkeys).

Users enroll with the `webauthn-register` or `webauthn-register-passwordless` required actions. Realm WebAuthn policy controls signature algorithms, attestation, user verification, and whether resident keys (discoverable credentials) are required for passkeys.

```bash
# Require WebAuthn user verification and prefer resident keys for passkeys
bin/kcadm.sh update realms/acme \
  -s 'webAuthnPolicyRpEntityName=ACME' \
  -s 'webAuthnPolicyUserVerificationRequirement=required' \
  -s 'webAuthnPolicyRequireResidentKey=Yes' \
  -s 'webAuthnPolicySignatureAlgorithms=["ES256","RS256"]'
```

### Conditional and Step-Up Authentication

A **Conditional sub-flow** executes only when its conditions hold. Built-in conditions include **Condition - User Role** (e.g. require MFA only for admins) and **Condition - User Configured** (run an authenticator only if the user has it set up).

**Step-up authentication** raises the assurance level for sensitive operations using ACR/LoA. By assigning a **Level of Authentication (LoA)** to flow steps, a client can request a higher level via the `acr_values` parameter; users already logged in at a lower level are challenged for the additional factor only when needed.

```text
acr_values=gold   # client requests a higher assurance level
# -> Keycloak prompts for the second factor mapped to "gold"
```

### Bind a Custom Flow to the Realm

After building `browser-mfa`, bind it as the realm's browser flow:

```bash
bin/kcadm.sh update realms/acme -s browserFlow=browser-mfa
```

Flows can also be bound **per client** via the client's authentication flow overrides, allowing one application to require MFA while another does not.

### Brute-Force Protection

Independent of flows, enable brute-force detection to lock accounts after repeated failures:

```bash
bin/kcadm.sh update realms/acme \
  -s bruteForceProtected=true \
  -s permanentLockout=false \
  -s failureFactor=5 \
  -s waitIncrementSeconds=60 \
  -s maxFailureWaitSeconds=900
```

### Extending Keycloak with SPIs

A **Service Provider Interface (SPI)** is Keycloak's extension mechanism. Many subsystems are pluggable: authenticators, user storage, event listeners, protocol mappers, and more. The most common custom extension is a **custom Authenticator** — for example, SMS-based OTP or a risk/context check.

A custom authenticator implements two interfaces:

```java
public class SmsAuthenticator implements Authenticator {
    @Override
    public void authenticate(AuthenticationFlowContext context) {
        UserModel user = context.getUser();
        String code = generateCode();
        sendSms(user.getFirstAttribute("phoneNumber"), code);
        context.challenge(
            context.form().createForm("sms-validation.ftl"));
    }

    @Override
    public void action(AuthenticationFlowContext context) {
        String entered = context.getHttpRequest()
            .getDecodedFormParameters().getFirst("code");
        if (isValid(entered)) context.success();
        else context.failureChallenge(
            AuthenticationFlowError.INVALID_CREDENTIALS,
            context.form().setError("Invalid code")
                   .createForm("sms-validation.ftl"));
    }
    // configuredFor, requiresUser, setRequiredActions, close ...
}

public class SmsAuthenticatorFactory implements AuthenticatorFactory {
    public static final String ID = "sms-authenticator";
    @Override public String getId() { return ID; }
    @Override public Authenticator create(KeycloakSession s) {
        return new SmsAuthenticator();
    }
    // getDisplayType, getRequirementChoices, getConfigProperties ...
}
```

Register the factory via a `META-INF/services/org.keycloak.authentication.AuthenticatorFactory` file, package as a JAR, and deploy it into the `providers/` directory. Re-run `kc.sh build` so the provider is picked up; the new authenticator then appears as an execution you can add to a flow.

```bash
cp sms-authenticator.jar /opt/keycloak/providers/
bin/kc.sh build
bin/kc.sh start --optimized
```

### Key Takeaways

- Authentication is an ordered tree of **executions** with **Required / Alternative / Conditional / Disabled** requirements.
- Always **copy** built-in flows before editing; bind a custom flow at the realm or per-client level.
- Enforce MFA with the **OTP Form** (TOTP) and **WebAuthn**; passkeys enable phishing-resistant passwordless login.
- Use **Conditional sub-flows** and **LoA/ACR** for role-based MFA and **step-up authentication**.
- Enable **brute-force protection** to throttle and lock accounts after repeated failures.
- Extend Keycloak via **SPIs** (custom authenticators, etc.); deploy JARs to `providers/` and re-run `kc.sh build`.
