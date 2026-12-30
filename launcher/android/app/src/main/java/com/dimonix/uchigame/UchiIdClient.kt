package com.dimonix.uchigame

import android.content.Context
import android.content.Intent
import android.net.Uri
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class UchiIdentity(
    val idToken: String,
    val refreshToken: String,
    val email: String,
    val localId: String
)

class UchiIdClient(private val context: Context) {
    companion object {
        const val API_BASE_URL = "https://uchi-game-cloud.onrender.com"
        private const val FIREBASE_API_KEY = "AIzaSyD3Er2iVYH6G5vj3YdF6Cj34EJXIXyEiiU"
        private const val CHATLY_ID_URL = "https://dimonix-developer.github.io/chatly-id/"
    }

    private fun request(url: String, method: String, body: JSONObject? = null): Pair<Int, String> {
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.requestMethod = method
        conn.connectTimeout = 20000
        conn.readTimeout = 20000
        if (body != null) {
            conn.doOutput = true
            conn.setRequestProperty("Content-Type", "application/json")
            conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
        }
        val code = conn.responseCode
        val stream = if (code in 200..299) conn.inputStream else conn.errorStream
        val text = stream?.bufferedReader()?.use { it.readText() } ?: ""
        conn.disconnect()
        return code to text
    }

    fun signIn(): UchiIdentity {
        val (startCode, startText) = request("$API_BASE_URL/v1/device/start", "POST", JSONObject())
        check(startCode in 200..299) { "Не удалось начать вход Uchi ID (HTTP $startCode)." }
        val start = JSONObject(startText)
        val sessionId = start.getString("sessionId")
        val deviceSecret = start.getString("deviceSecret")
        val userCode = start.getString("userCode")

        val verify = Uri.parse(CHATLY_ID_URL).buildUpon()
            .appendQueryParameter("uchiDeviceCode", userCode).build()
        context.startActivity(Intent(Intent.ACTION_VIEW, verify).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))

        var customToken: String? = null
        var attempts = 0
        while (attempts < 100 && customToken.isNullOrBlank()) {
            Thread.sleep(3000)
            val (code, text) = request("$API_BASE_URL/v1/device/poll", "POST",
                JSONObject().put("sessionId", sessionId).put("deviceSecret", deviceSecret))
            if (code == 202) {
                attempts++
                continue
            }
            check(code in 200..299) { "Не удалось проверить вход Uchi ID (HTTP $code)." }
            customToken = JSONObject(text).getString("customToken")
        }
        check(!customToken.isNullOrBlank()) { "Время ожидания входа истекло." }

        val (exchangeCode, exchangeText) = request(
            "https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=$FIREBASE_API_KEY",
            "POST",
            JSONObject().put("token", customToken).put("returnSecureToken", true)
        )
        check(exchangeCode in 200..299) { "Firebase не принял Uchi ID token (HTTP $exchangeCode)." }
        val result = JSONObject(exchangeText)
        return UchiIdentity(
            result.getString("idToken"),
            result.getString("refreshToken"),
            result.optString("email"),
            result.getString("localId")
        )
    }
}
