package com.dimonix.uchigame

import android.app.Activity
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    private val background = Color.rgb(17, 19, 26)
    private val accent = Color.rgb(139, 124, 255)
    private lateinit var gamesContainer: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        showLibrary()
    }

    private fun showLibrary() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(22, 36, 22, 24)
            setBackgroundColor(background)
        }
        val title = TextView(this).apply {
            text = "UCHI GAME"
            textSize = 29f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.WHITE)
        }
        val subtitle = TextView(this).apply {
            text = "ТВОЯ ИГРОВАЯ БИБЛИОТЕКА"
            textSize = 11f
            setTextColor(Color.LTGRAY)
            setPadding(1, 5, 0, 20)
        }
        val account = Button(this).apply {
            text = "Uchi ID • Подключение"
            setOnClickListener {
                Toast.makeText(this@MainActivity,
                    "Uchi ID: нужно выбрать отдельные аккаунты или вход через Chatly ID.",
                    Toast.LENGTH_LONG).show()
            }
        }
        gamesContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        val scroll = ScrollView(this).apply {
            addView(gamesContainer)
        }
        val cloud = Button(this).apply {
            text = "Облачные сохранения"
            setOnClickListener {
                Toast.makeText(this@MainActivity,
                    "Uchi Cloud будет доступен после настройки сервера и Uchi ID.",
                    Toast.LENGTH_LONG).show()
            }
        }
        root.addView(title)
        root.addView(subtitle)
        root.addView(account)
        root.addView(scroll, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f
        ).apply { topMargin = 18; bottomMargin = 14 })
        root.addView(cloud)
        setContentView(root)
        loadInstalledGames()
    }

    private fun loadInstalledGames() {
        gamesContainer.removeAllViews()
        val pm = packageManager
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val activities = pm.queryIntentActivities(intent, 0)
            .filter { it.activityInfo.packageName != packageName }
            .distinctBy { it.activityInfo.packageName }
            .sortedBy { it.loadLabel(pm).toString().lowercase() }

        if (activities.isEmpty()) {
            val empty = TextView(this).apply {
                text = "Не найдено установленных приложений с игровым экраном."
                setTextColor(Color.LTGRAY)
            }
            gamesContainer.addView(empty)
            return
        }

        for (resolved in activities) {
            val app = resolved.activityInfo.applicationInfo
            val label = resolved.loadLabel(pm).toString()
            val packageName = resolved.activityInfo.packageName
            val card = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(16, 14, 16, 14)
                setBackgroundColor(Color.rgb(37, 42, 57))
            }
            val name = TextView(this).apply {
                text = label
                textSize = 17f
                typeface = Typeface.DEFAULT_BOLD
                setTextColor(Color.WHITE)
            }
            val pkg = TextView(this).apply {
                text = packageName
                textSize = 10f
                setTextColor(Color.LTGRAY)
            }
            val play = Button(this).apply {
                text = "ИГРАТЬ"
                setOnClickListener { launchGame(packageName) }
            }
            card.addView(name)
            card.addView(pkg)
            card.addView(play)
            val params = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = 12 }
            gamesContainer.addView(card, params)
        }
    }

    private fun launchGame(packageName: String) {
        val gameIntent = packageManager.getLaunchIntentForPackage(packageName)
        if (gameIntent == null) {
            Toast.makeText(this, "Не удалось открыть приложение.", Toast.LENGTH_SHORT).show()
            return
        }
        showSplash {
            gameIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(gameIntent)
            finish()
        }
    }

    private fun showSplash(onFinished: () -> Unit) {
        val splash = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(background)
        }
        val logo = TextView(this).apply {
            text = "UCHI GAME"
            textSize = 34f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
        }
        val caption = TextView(this).apply {
            text = "Запуск игры…"
            textSize = 14f
            setTextColor(Color.LTGRAY)
            gravity = Gravity.CENTER
        }
        splash.addView(logo)
        splash.addView(caption)
        setContentView(splash)
        splash.postDelayed({ onFinished() }, 1000)
    }
}
