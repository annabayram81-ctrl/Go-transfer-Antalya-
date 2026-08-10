package com.gotransfer.antalya

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.SslErrorHandler
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var errorView: View
    private lateinit var rootView: FrameLayout

    private val siteUri: Uri by lazy { Uri.parse(getString(R.string.site_url)) }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        configureSystemBars()

        rootView = FrameLayout(this).apply {
            setBackgroundColor(getColorCompat(R.color.gotransfer_background))
        }
        applySystemBarInsets(rootView)

        webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
            setBackgroundColor(Color.parseColor("#0E1013"))
            overScrollMode = View.OVER_SCROLL_NEVER
            isHorizontalScrollBarEnabled = false
            webViewClient = GoTransferWebViewClient()
            configureSettings(settings)
        }

        errorView = buildErrorView()
        rootView.addView(webView)
        rootView.addView(errorView)
        setContentView(rootView)
        installBackNavigation()

        if (savedInstanceState == null) {
            webView.loadUrl(siteUri.toString())
        } else if (webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(siteUri.toString())
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    override fun onResume() {
        super.onResume()
        configureSystemBars()
        ViewCompat.requestApplyInsets(rootView)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            configureSystemBars()
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        configureSystemBars()
        ViewCompat.requestApplyInsets(rootView)
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.destroy()
        }
        super.onDestroy()
    }

    private fun configureSystemBars() {
        window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN)
        WindowCompat.setDecorFitsSystemWindows(window, true)

        val darkTheme =
            resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK ==
                Configuration.UI_MODE_NIGHT_YES
        val barColor = getColorCompat(R.color.gotransfer_background)
        window.navigationBarColor = barColor
        window.statusBarColor = barColor

        WindowInsetsControllerCompat(window, window.decorView).apply {
            show(WindowInsetsCompat.Type.navigationBars())
            show(WindowInsetsCompat.Type.statusBars())
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_DEFAULT
            isAppearanceLightNavigationBars = !darkTheme
            isAppearanceLightStatusBars = !darkTheme
        }
    }

    private fun applySystemBarInsets(view: View) {
        ViewCompat.setOnApplyWindowInsetsListener(view) { target, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.displayCutout(),
            )
            target.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        ViewCompat.requestApplyInsets(view)
    }

    private fun installBackNavigation() {
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    navigateBackOrExit()
                }
            },
        )
    }

    private fun navigateBackOrExit() {
        if (webView.canGoBack()) {
            webView.goBack()
            return
        }

        val currentUri = webView.url?.let(Uri::parse)
        if (currentUri != null && shouldOpenInsideApp(currentUri) && !isHomePage(currentUri)) {
            webView.loadUrl(siteUri.toString())
            return
        }

        finish()
    }

    private fun isHomePage(uri: Uri): Boolean {
        val currentPath = uri.path.orEmpty().trimEnd('/')
        val homePath = siteUri.path.orEmpty().trimEnd('/')
        return currentPath == homePath
    }

    private fun configureSettings(settings: WebSettings) {
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.loadsImagesAutomatically = true
        settings.mediaPlaybackRequiresUserGesture = true
        settings.userAgentString = "${settings.userAgentString} GoTransferAndroid/1.0"
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.setSupportMultipleWindows(false)
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.safeBrowsingEnabled = true
        }
    }

    private fun buildErrorView(): View {
        val container = LinearLayout(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
            gravity = Gravity.CENTER
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(getColorCompat(R.color.gotransfer_background))
            setPadding(dp(32), dp(32), dp(32), dp(32))
            visibility = View.GONE
        }

        val title = TextView(this).apply {
            gravity = Gravity.CENTER
            text = getString(R.string.loading_error_title)
            setTextColor(getColorCompat(R.color.gotransfer_ink))
            textSize = 22f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
        }

        val message = TextView(this).apply {
            gravity = Gravity.CENTER
            text = getString(R.string.loading_error_message)
            setTextColor(getColorCompat(R.color.gotransfer_muted))
            textSize = 16f
            setPadding(0, dp(12), 0, dp(24))
        }

        val retry = Button(this).apply {
            text = getString(R.string.retry)
            setTextColor(Color.WHITE)
            setBackgroundColor(getColorCompat(R.color.gotransfer_ink))
            setOnClickListener {
                hideLoadError()
                webView.loadUrl(siteUri.toString())
            }
        }

        container.addView(title)
        container.addView(message)
        container.addView(retry)
        return container
    }

    private fun shouldOpenInsideApp(uri: Uri): Boolean {
        return uri.scheme.equals("https", ignoreCase = true) &&
            uri.host.equals(siteUri.host, ignoreCase = true)
    }

    private fun openExternally(uri: Uri): Boolean {
        val intent = Intent(Intent.ACTION_VIEW, uri).apply {
            addCategory(Intent.CATEGORY_BROWSABLE)
        }
        return try {
            startActivity(intent)
            true
        } catch (_: ActivityNotFoundException) {
            false
        }
    }

    private fun showLoadError() {
        webView.visibility = View.GONE
        errorView.visibility = View.VISIBLE
    }

    private fun hideLoadError() {
        errorView.visibility = View.GONE
        webView.visibility = View.VISIBLE
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun getColorCompat(colorRes: Int): Int = getColor(colorRes)

    private inner class GoTransferWebViewClient : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            return if (shouldOpenInsideApp(request.url)) false else openExternally(request.url)
        }

        @Deprecated("Deprecated in Android API 24")
        override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean {
            val uri = Uri.parse(url)
            return if (shouldOpenInsideApp(uri)) false else openExternally(uri)
        }

        override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
            hideLoadError()
        }

        override fun onReceivedError(
            view: WebView,
            request: WebResourceRequest,
            error: WebResourceError,
        ) {
            if (request.isForMainFrame) showLoadError()
        }

        override fun onReceivedHttpError(
            view: WebView,
            request: WebResourceRequest,
            errorResponse: WebResourceResponse,
        ) {
            if (request.isForMainFrame) showLoadError()
        }

        override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
            handler.cancel()
            showLoadError()
        }
    }
}
