package com.dimonix.uchigame

import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** Opt-in ZIP save API client. Run methods off the Android main thread. */
class UchiSaveClient(
    private val baseUrl: String,
    private val firebaseIdToken: String
) {
    private fun encoded(value: String) = URLEncoder.encode(value, "UTF-8")

    private fun connection(path: String, method: String, consent: Boolean = false): HttpURLConnection {
        val conn = URL(baseUrl.trimEnd('/') + path).openConnection() as HttpURLConnection
        conn.requestMethod = method
        conn.setRequestProperty("Authorization", "Bearer $firebaseIdToken")
        if (consent) conn.setRequestProperty("X-Uchi-Save-Consent", "true")
        conn.connectTimeout = 15000
        conn.readTimeout = 30000
        return conn
    }

    fun upload(gameId: String, slot: String, zipFile: File, playerConsent: Boolean) {
        require(playerConsent) { "Player consent is required." }
        require(zipFile.isFile && zipFile.extension.equals("zip", true)) { "A ZIP archive is required." }
        val boundary = "UchiBoundary" + System.currentTimeMillis()
        val conn = connection("/v1/saves/${encoded(gameId)}/${encoded(slot)}", "PUT", true)
        conn.doOutput = true
        conn.setRequestProperty("Content-Type", "multipart/form-data; boundary=$boundary")
        conn.outputStream.use { out ->
            out.write("--$boundary\r\n".toByteArray())
            out.write("Content-Disposition: form-data; name=\"save\"; filename=\"${slot}.zip\"\r\n".toByteArray())
            out.write("Content-Type: application/zip\r\n\r\n".toByteArray())
            zipFile.inputStream().use { it.copyTo(out) }
            out.write("\r\n--$boundary--\r\n".toByteArray())
        }
        check(conn.responseCode in 200..299) { "Cloud upload failed: HTTP " + conn.responseCode }
        conn.disconnect()
    }

    fun list(gameId: String): JSONObject {
        val conn = connection("/v1/saves/${encoded(gameId)}", "GET")
        val response = conn.inputStream.bufferedReader().use { it.readText() }
        conn.disconnect()
        return JSONObject(response)
    }

    fun download(gameId: String, slot: String, destinationZip: File, playerConsent: Boolean) {
        require(playerConsent) { "Player consent is required." }
        val conn = connection("/v1/saves/${encoded(gameId)}/${encoded(slot)}", "GET", true)
        check(conn.responseCode in 200..299) { "Cloud download failed: HTTP " + conn.responseCode }
        conn.inputStream.use { input -> destinationZip.outputStream().use { input.copyTo(it) } }
        conn.disconnect()
    }

    fun delete(gameId: String, slot: String, playerConsent: Boolean) {
        require(playerConsent) { "Player consent is required." }
        val conn = connection("/v1/saves/${encoded(gameId)}/${encoded(slot)}", "DELETE", true)
        check(conn.responseCode in 200..299) { "Cloud delete failed: HTTP " + conn.responseCode }
        conn.disconnect()
    }
}
