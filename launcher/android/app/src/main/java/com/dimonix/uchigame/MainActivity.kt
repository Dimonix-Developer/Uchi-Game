package com.dimonix.uchigame

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    private val background = Color.rgb(17, 19, 26)
    private val accent = Color.rgb(139, 124, 255)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        showLauncher()
    }

    private fun showLauncher() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(28, 36, 28, 28)
            setBackgroundColor(background)
        }

        val title = TextView(this).apply {
            text = "UCHI GAME"
            textSize = 30f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
        }
        val subtitle = TextView(this).apply {
            text = "Твоя игровая библиотека"
            textSize = 16f
            setTextColor(Color.LTGRAY)
            gravity = Gravity.CENTER
        }
        val packageInput = EditText(this).apply {
            hint = "Пакет игры, например com.example.game"
            setSingleLine(true)
            setTextColor(Color.WHITE)
            setHintTextColor(Color.GRAY)
        }
        val play = Button(this).apply {
            text = "ИГРАТЬ"
            setTextColor(Color.WHITE)
            setBackgroundColor(accent)
            setOnClickListener { launchGame(packageInput.text.toString().trim()) }
        }
        val note = TextView(this).apply {
            text = "Android • Вертикальный режим • Preview"
            textSize = 12f
            setTextColor(Color.GRAY)
            gravity = Gravity.CENTER
        }

        root.addView(title, matchWrap())
        root.addView(subtitle, matchWrap())
        root.addView(packageInput, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = 30 })
        root.addView(play, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = 14 })
        root.addView(note, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = 28 })
        setContentView(root)
    }

    private fun launchGame(packageName: String) {
        if (packageName.isBlank()) {
            Toast.makeText(this, "Введи package name игры", Toast.LENGTH_SHORT).show()
            return
        }
        val gameIntent = packageManager.getLaunchIntentForPackage(packageName)
        if (gameIntent == null) {
            Toast.makeText(this, "Игра не найдена или не установлена", Toast.LENGTH_LONG).show()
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
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
        }
        val caption = TextView(this).apply {
            text = "Запуск игры…"
            textSize = 14f
            setTextColor(Color.LTGRAY)
            gravity = Gravity.CENTER
        }
        splash.addView(logo, matchWrap())
        splash.addView(caption, matchWrap())
        setContentView(splash)
        splash.postDelayed({ onFinished() }, 1100)
    }

    private fun matchWrap() = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
    )
}
