# Google Pay
## 7. Android Integration (PaymentsClient)

This document covers the native **Android** integration using the **Google Play services Wallet** library. The JSON request/response schema is identical to the web (file 03), so the focus here is the Android-specific plumbing: dependencies, the **`PaymentsClient`**, **`isReadyToPay()`**, and obtaining a result via the modern **Activity Result API**.

### Requirements

| Requirement | Value |
|-------------|-------|
| Distribution | App published on **Google Play** |
| `minSdkVersion` | **21** or higher |
| `compileSdkVersion` | **34** or higher |
| Library | `com.google.android.gms:play-services-wallet` **19.x+** |
| Manifest | Wallet `meta-data` enabled (file 02) |

### Dependencies

```kotlin
// build.gradle.kts (app)
dependencies {
    implementation("com.google.android.gms:play-services-wallet:19.4.0")
    // Optional, for the branded button in Compose:
    implementation("com.google.pay.button:compose-pay-button:0.1.3")
}
```

### Creating the PaymentsClient

`PaymentsClient` is created from `Wallet.getPaymentsClient()` with a `WalletOptions` carrying the environment.

```kotlin
import com.google.android.gms.wallet.PaymentsClient
import com.google.android.gms.wallet.Wallet
import com.google.android.gms.wallet.WalletConstants

fun createPaymentsClient(activity: Activity): PaymentsClient {
    val options = Wallet.WalletOptions.Builder()
        .setEnvironment(WalletConstants.ENVIRONMENT_TEST) // _PRODUCTION when live
        .build()
    return Wallet.getPaymentsClient(activity, options)
}
```

`WalletConstants.ENVIRONMENT_TEST` ⇄ `ENVIRONMENT_PRODUCTION` mirror the web `environment` flag.

### Building the JSON Requests

The requests are the same JSON as web; build them with `JSONObject` (or load from resources). Below is a compact builder for the base request, the readiness request, and the full payment request.

```kotlin
private const val API_VERSION = 2
private const val API_VERSION_MINOR = 0

private fun baseRequest() = JSONObject().apply {
    put("apiVersion", API_VERSION)
    put("apiVersionMinor", API_VERSION_MINOR)
}

private fun baseCardPaymentMethod() = JSONObject().apply {
    put("type", "CARD")
    put("parameters", JSONObject().apply {
        put("allowedAuthMethods", JSONArray(listOf("PAN_ONLY", "CRYPTOGRAM_3DS")))
        put("allowedCardNetworks", JSONArray(listOf("AMEX", "MASTERCARD", "VISA")))
    })
}

private fun gatewayTokenizationSpecification() = JSONObject().apply {
    put("type", "PAYMENT_GATEWAY")
    put("parameters", JSONObject(mapOf(
        "gateway" to "example",
        "gatewayMerchantId" to "exampleGatewayMerchantId"
    )))
}

private fun cardPaymentMethod() = baseCardPaymentMethod().apply {
    put("tokenizationSpecification", gatewayTokenizationSpecification())
}
```

### isReadyToPay() on Android

`isReadyToPay()` returns a `Task<Boolean>`. Gate button visibility on it.

```kotlin
import com.google.android.gms.wallet.IsReadyToPayRequest

fun fetchCanUseGooglePay(client: PaymentsClient, onResult: (Boolean) -> Unit) {
    val request = IsReadyToPayRequest.fromJson(
        baseRequest().apply {
            put("allowedPaymentMethods", JSONArray().put(baseCardPaymentMethod()))
        }.toString()
    )
    client.isReadyToPay(request).addOnCompleteListener { task ->
        onResult(runCatching { task.getResult(ApiException::class.java) }.getOrDefault(false))
    }
}
```

### Building the PaymentDataRequest

```kotlin
private fun transactionInfo(price: String) = JSONObject().apply {
    put("totalPrice", price)
    put("totalPriceStatus", "FINAL")
    put("currencyCode", "USD")
    put("countryCode", "US")
}

private fun merchantInfo() = JSONObject().apply {
    put("merchantName", "Example Merchant")
    put("merchantId", "12345678901234567890") // required in PRODUCTION
}

fun paymentDataRequestJson(price: String): String = baseRequest().apply {
    put("allowedPaymentMethods", JSONArray().put(cardPaymentMethod()))
    put("transactionInfo", transactionInfo(price))
    put("merchantInfo", merchantInfo())
}.toString()
```

### Launching Payment with the Activity Result API

Wallet **19.3.0+** provides Activity Result **contracts** — `GetPaymentDataResult` (and `GetPaymentData`) — replacing the legacy `onActivityResult`/`AutoResolveHelper` pattern. Register a launcher and resolve the task through it.

```kotlin
import com.google.android.gms.wallet.contract.TaskResultContracts.GetPaymentDataResult
import com.google.android.gms.wallet.PaymentData
import com.google.android.gms.wallet.PaymentDataRequest

private lateinit var paymentDataLauncher: ActivityResultLauncher<Task<PaymentData>>

override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    paymentDataLauncher = registerForActivityResult(GetPaymentDataResult()) { result ->
        when (result.status.statusCode) {
            CommonStatusCodes.SUCCESS ->
                result.result?.let { handlePaymentSuccess(it) }
            CommonStatusCodes.CANCELED -> { /* user dismissed */ }
            AutoResolveHelper.RESULT_ERROR ->
                handleError(result.status.statusCode, result.status.statusMessage)
        }
    }
}

fun requestPayment() {
    val request = PaymentDataRequest.fromJson(paymentDataRequestJson("12.34"))
    paymentDataLauncher.launch(paymentsClient.loadPaymentData(request))
}
```

### Reading the Token from PaymentData

```kotlin
fun handlePaymentSuccess(paymentData: PaymentData) {
    val json = paymentData.toJson()
    val token = JSONObject(json)
        .getJSONObject("paymentMethodData")
        .getJSONObject("tokenizationData")
        .getString("token")
    // Send `token` to your backend (file 06). Do NOT charge on the device.
    sendTokenToServer(token)
}
```

The token is the same opaque ECv2 JSON string as on web — forward it verbatim.

### Legacy vs. Modern Result Handling

| Approach | Status | Notes |
|----------|--------|-------|
| `AutoResolveHelper.resolveTask` + `onActivityResult` | Legacy | Still works; deprecated pattern |
| `registerForActivityResult(GetPaymentDataResult())` | **Recommended** | Lifecycle-safe, Wallet 19.3.0+ |

Prefer the Activity Result contracts for new code; they avoid request-code management and survive configuration changes cleanly.

### Key Takeaways

- Add **`play-services-wallet` 19.x+**, target `minSdk 21` / `compileSdk 34+`, and ship via **Google Play**.
- Build the **`PaymentsClient`** from `Wallet.getPaymentsClient()` with `ENVIRONMENT_TEST`/`_PRODUCTION`.
- The request/response **JSON is identical to web**; build it with `JSONObject` or `fromJson`.
- Gate the button on **`isReadyToPay()`** (returns a `Task<Boolean>`).
- Launch payment via the **Activity Result contract `GetPaymentDataResult`** (Wallet 19.3.0+) instead of legacy `onActivityResult`.
- Read the token from `PaymentData.toJson()` at `paymentMethodData.tokenizationData.token` and **send it to your server** to charge.
