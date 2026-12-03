.class public Lcom/shilian/linkharvest/MainActivity;
.super Landroid/app/Activity;

.field private web:Landroid/webkit/WebView;
.field public root:Landroid/widget/FrameLayout;
.field public bar:Landroid/view/View;

.method public constructor <init>()V
    .locals 0
    invoke-direct {p0}, Landroid/app/Activity;-><init>()V
    return-void
.end method

.method protected onCreate(Landroid/os/Bundle;)V
    .locals 4
    invoke-super {p0, p1}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V

    :try_start_oncreate
    invoke-direct {p0}, Lcom/shilian/linkharvest/MainActivity;->buildUi()V
    invoke-direct {p0}, Lcom/shilian/linkharvest/MainActivity;->openIntent()V
    invoke-direct {p0}, Lcom/shilian/linkharvest/MainActivity;->loadApp()V
    invoke-direct {p0}, Lcom/shilian/linkharvest/MainActivity;->askNotification()V
    :try_end_oncreate
    .catch Ljava/lang/Throwable; {:try_start_oncreate .. :try_end_oncreate} :catch_oncreate

    return-void

    :catch_oncreate
    move-exception v0
    invoke-direct {p0, v0}, Lcom/shilian/linkharvest/MainActivity;->showFatal(Ljava/lang/Throwable;)V
    return-void
.end method

.method private showFatal(Ljava/lang/Throwable;)V
    .locals 5
    :try_start_f
    new-instance v0, Landroid/widget/TextView;
    invoke-direct {v0, p0}, Landroid/widget/TextView;-><init>(Landroid/content/Context;)V
    const-string v1, "#FF0B0E13"
    invoke-static {v1}, Landroid/graphics/Color;->parseColor(Ljava/lang/String;)I
    move-result v1
    invoke-virtual {v0, v1}, Landroid/widget/TextView;->setBackgroundColor(I)V
    const-string v1, "#FFFF7A7A"
    invoke-static {v1}, Landroid/graphics/Color;->parseColor(Ljava/lang/String;)I
    move-result v1
    invoke-virtual {v0, v1}, Landroid/widget/TextView;->setTextColor(I)V
    const/high16 v1, 0x41400000
    invoke-virtual {v0, v1}, Landroid/widget/TextView;->setTextSize(F)V
    const-string v1, "初始化失败\n\n"
    invoke-static {p1}, Landroid/util/Log;->getStackTraceString(Ljava/lang/Throwable;)Ljava/lang/String;
    move-result-object v2
    new-instance v3, Ljava/lang/StringBuilder;
    invoke-direct {v3}, Ljava/lang/StringBuilder;-><init>()V
    invoke-virtual {v3, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    invoke-virtual {v3, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    invoke-virtual {v3}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;
    move-result-object v1
    invoke-virtual {v0, v1}, Landroid/widget/TextView;->setText(Ljava/lang/CharSequence;)V
    const/16 v1, 0x18
    invoke-virtual {v0, v1, v1, v1, v1}, Landroid/widget/TextView;->setPadding(IIII)V
    invoke-virtual {p0, v0}, Lcom/shilian/linkharvest/MainActivity;->setContentView(Landroid/view/View;)V
    :try_end_f
    .catch Ljava/lang/Throwable; {:try_start_f .. :try_end_f} :catch_f
    :catch_f
    return-void
.end method

.method private buildUi()V
    .locals 4
    invoke-direct {p0}, Lcom/shilian/linkharvest/MainActivity;->ensureWebView()V

    new-instance v0, Landroid/widget/FrameLayout;
    invoke-direct {v0, p0}, Landroid/widget/FrameLayout;-><init>(Landroid/content/Context;)V
    iput-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->root:Landroid/widget/FrameLayout;

    const-string v1, "#FF0B0E13"
    invoke-static {v1}, Landroid/graphics/Color;->parseColor(Ljava/lang/String;)I
    move-result v1
    invoke-virtual {v0, v1}, Landroid/widget/FrameLayout;->setBackgroundColor(I)V

    new-instance v2, Landroid/widget/FrameLayout$LayoutParams;
    const/4 v3, -0x1
    invoke-direct {v2, v3, v3}, Landroid/widget/FrameLayout$LayoutParams;-><init>(II)V
    iget-object v3, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    invoke-virtual {v0, v3, v2}, Landroid/widget/FrameLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V

    invoke-direct {p0}, Lcom/shilian/linkharvest/MainActivity;->buildProgressBar()V

    invoke-virtual {p0, v0}, Lcom/shilian/linkharvest/MainActivity;->setContentView(Landroid/view/View;)V

    invoke-direct {p0}, Lcom/shilian/linkharvest/MainActivity;->applyInsets()V
    return-void
.end method

.method private buildProgressBar()V
    .locals 4
    new-instance v0, Landroid/view/View;
    invoke-direct {v0, p0}, Landroid/view/View;-><init>(Landroid/content/Context;)V
    iput-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->bar:Landroid/view/View;

    new-instance v1, Landroid/graphics/drawable/GradientDrawable;
    invoke-direct {v1}, Landroid/graphics/drawable/GradientDrawable;-><init>()V
    const/4 v2, 0x0
    invoke-virtual {v1, v2}, Landroid/graphics/drawable/GradientDrawable;->setShape(I)V
    const-string v3, "#FF4C8DFF"
    invoke-static {v3}, Landroid/graphics/Color;->parseColor(Ljava/lang/String;)I
    move-result v3
    invoke-virtual {v1, v3}, Landroid/graphics/drawable/GradientDrawable;->setColor(I)V
    invoke-virtual {v0, v1}, Landroid/view/View;->setBackground(Landroid/graphics/drawable/Drawable;)V

    const/16 v1, 0x8
    invoke-virtual {v0, v1}, Landroid/view/View;->setVisibility(I)V

    new-instance v1, Landroid/widget/FrameLayout$LayoutParams;
    const/4 v3, 0x2
    invoke-direct {v1, v2, v3}, Landroid/widget/FrameLayout$LayoutParams;-><init>(II)V
    const/4 v3, 0x3
    iput v3, v1, Landroid/widget/FrameLayout$LayoutParams;->gravity:I

    iget-object v3, p0, Lcom/shilian/linkharvest/MainActivity;->root:Landroid/widget/FrameLayout;
    invoke-virtual {v3, v0, v1}, Landroid/widget/FrameLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V
    return-void
.end method

.method private loadApp()V
    .locals 2
    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    const-string v1, "file:///android_asset/index.html"
    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V
    return-void
.end method

.method private ensureWebView()V
    .locals 5
    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    if-eqz v0, :cond_a0
    return-void
    :cond_a0

    new-instance v0, Landroid/webkit/WebView;
    invoke-direct {v0, p0}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V
    iput-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;
    move-result-object v0

    const/4 v1, 0x1
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setJavaScriptEnabled(Z)V
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setDomStorageEnabled(Z)V
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setDatabaseEnabled(Z)V
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setAllowFileAccess(Z)V
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setAllowContentAccess(Z)V
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setLoadsImagesAutomatically(Z)V
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setUseWideViewPort(Z)V
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setLoadWithOverviewMode(Z)V

    const/4 v2, 0x0
    invoke-virtual {v0, v2}, Landroid/webkit/WebSettings;->setSupportZoom(Z)V
    invoke-virtual {v0, v2}, Landroid/webkit/WebSettings;->setBuiltInZoomControls(Z)V
    invoke-virtual {v0, v2}, Landroid/webkit/WebSettings;->setDisplayZoomControls(Z)V

    invoke-virtual {v0, v2}, Landroid/webkit/WebSettings;->setMixedContentMode(I)V

    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    invoke-virtual {v0, v2}, Landroid/webkit/WebView;->setBackgroundColor(I)V
    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setVerticalScrollBarEnabled(Z)V
    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    invoke-virtual {v0, v2}, Landroid/webkit/WebView;->setHorizontalScrollBarEnabled(Z)V

    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    new-instance v3, Lcom/shilian/linkharvest/MainActivity$Client;
    invoke-direct {v3, p0}, Lcom/shilian/linkharvest/MainActivity$Client;-><init>(Lcom/shilian/linkharvest/MainActivity;)V
    invoke-virtual {v0, v3}, Landroid/webkit/WebView;->setWebViewClient(Landroid/webkit/WebViewClient;)V

    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    new-instance v3, Lcom/shilian/linkharvest/MainActivity$Chrome;
    invoke-direct {v3, p0}, Lcom/shilian/linkharvest/MainActivity$Chrome;-><init>(Lcom/shilian/linkharvest/MainActivity;)V
    invoke-virtual {v0, v3}, Landroid/webkit/WebView;->setWebChromeClient(Landroid/webkit/WebChromeClient;)V

    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    invoke-static {v0}, Lcom/shilian/linkharvest/Net;->attach(Landroid/webkit/WebView;)V

    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    new-instance v3, Lcom/shilian/linkharvest/Bridge;
    iget-object v4, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    invoke-direct {v3, p0, v4}, Lcom/shilian/linkharvest/Bridge;-><init>(Landroid/app/Activity;Landroid/webkit/WebView;)V
    const-string v4, "XS"
    invoke-virtual {v0, v3, v4}, Landroid/webkit/WebView;->addJavascriptInterface(Ljava/lang/Object;Ljava/lang/String;)V
    return-void
.end method

.method private applyInsets()V
    .locals 2
    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    if-nez v0, :cond_i0
    return-void
    :cond_i0
    new-instance v1, Lcom/shilian/linkharvest/MainActivity$Insets;
    invoke-direct {v1, p0}, Lcom/shilian/linkharvest/MainActivity$Insets;-><init>(Lcom/shilian/linkharvest/MainActivity;)V
    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setOnApplyWindowInsetsListener(Landroid/view/View$OnApplyWindowInsetsListener;)V
    return-void
.end method

.method private askNotification()V
    .locals 3
    sget v0, Landroid/os/Build$VERSION;->SDK_INT:I
    const/16 v1, 0x21
    if-ge v0, v1, :cond_n0
    return-void
    :cond_n0

    :try_start_n
    const-string v0, "android.permission.POST_NOTIFICATIONS"
    invoke-virtual {p0, v0}, Lcom/shilian/linkharvest/MainActivity;->checkSelfPermission(Ljava/lang/String;)I
    move-result v1
    if-nez v1, :cond_ask
    return-void
    :cond_ask
    const/4 v1, 0x1
    new-array v1, v1, [Ljava/lang/String;
    const/4 v2, 0x0
    aput-object v0, v1, v2
    const/16 v2, 0x270f
    invoke-virtual {p0, v1, v2}, Lcom/shilian/linkharvest/MainActivity;->requestPermissions([Ljava/lang/String;I)V
    :try_end_n
    .catch Ljava/lang/Throwable; {:try_start_n .. :try_end_n} :catch_n
    :catch_n
    return-void
.end method

.method private openIntent()V
    .locals 4
    invoke-virtual {p0}, Lcom/shilian/linkharvest/MainActivity;->getIntent()Landroid/content/Intent;
    move-result-object v0
    if-nez v0, :cond_p0
    return-void
    :cond_p0
    invoke-virtual {v0}, Landroid/content/Intent;->getAction()Ljava/lang/String;
    move-result-object v1
    if-nez v1, :cond_p1
    return-void
    :cond_p1

    const/4 v2, 0x0
    const-string v3, "android.intent.action.SEND"
    invoke-virtual {v3, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v3
    if-eqz v3, :cond_p2
    const-string v3, "android.intent.extra.TEXT"
    invoke-virtual {v0, v3}, Landroid/content/Intent;->getStringExtra(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v2
    goto :cond_p3
    :cond_p2
    const-string v3, "android.intent.action.VIEW"
    invoke-virtual {v3, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v3
    if-eqz v3, :cond_p3
    invoke-virtual {v0}, Landroid/content/Intent;->getDataString()Ljava/lang/String;
    move-result-object v2

    :cond_p3
    if-eqz v2, :cond_p4
    invoke-static {v2}, Lcom/shilian/linkharvest/Bridge;->setShared(Ljava/lang/String;)V
    :cond_p4
    return-void
.end method

.method protected onNewIntent(Landroid/content/Intent;)V
    .locals 3
    invoke-super {p0, p1}, Landroid/app/Activity;->onNewIntent(Landroid/content/Intent;)V
    invoke-virtual {p0, p1}, Lcom/shilian/linkharvest/MainActivity;->setIntent(Landroid/content/Intent;)V
    if-nez p1, :cond_n0
    return-void
    :cond_n0

    invoke-virtual {p1}, Landroid/content/Intent;->getDataString()Ljava/lang/String;
    move-result-object v0
    if-eqz v0, :cond_n1
    invoke-static {v0}, Lcom/shilian/linkharvest/Bridge;->setShared(Ljava/lang/String;)V
    :cond_n1

    const-string v1, "android.intent.extra.TEXT"
    invoke-virtual {p1, v1}, Landroid/content/Intent;->getStringExtra(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v1
    if-eqz v1, :cond_n2
    invoke-static {v1}, Lcom/shilian/linkharvest/Bridge;->setShared(Ljava/lang/String;)V
    :cond_n2

    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    if-eqz v0, :cond_n3
    const-string v1, "window.XS_PULL&&window.XS_PULL();"
    const/4 v2, 0x0
    invoke-virtual {v0, v1, v2}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V
    :cond_n3
    return-void
.end method

.method public onBackPressed()V
    .locals 4
    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    if-nez v0, :cond_b0
    invoke-super {p0}, Landroid/app/Activity;->onBackPressed()V
    return-void
    :cond_b0

    new-instance v1, Lcom/shilian/linkharvest/MainActivity$BackCb;
    invoke-direct {v1, p0}, Lcom/shilian/linkharvest/MainActivity$BackCb;-><init>(Lcom/shilian/linkharvest/MainActivity;)V

    :try_start_b
    const-string v2, "(window.XS_BACK&&window.XS_BACK())?1:0"
    invoke-virtual {v0, v2, v1}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V
    :try_end_b
    .catch Ljava/lang/Throwable; {:try_start_b .. :try_end_b} :catch_b
    return-void

    :catch_b
    invoke-super {p0}, Landroid/app/Activity;->onBackPressed()V
    return-void
.end method

.method protected onDestroy()V
    .locals 1
    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity;->web:Landroid/webkit/WebView;
    if-eqz v0, :cond_d0
    invoke-virtual {v0}, Landroid/webkit/WebView;->destroy()V
    :cond_d0
    invoke-super {p0}, Landroid/app/Activity;->onDestroy()V
    return-void
.end method
