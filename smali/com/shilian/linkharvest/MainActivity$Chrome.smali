.class public Lcom/shilian/linkharvest/MainActivity$Chrome;
.super Landroid/webkit/WebChromeClient;

.field final synthetic outer:Lcom/shilian/linkharvest/MainActivity;

.method public constructor <init>(Lcom/shilian/linkharvest/MainActivity;)V
    .locals 0
    invoke-direct {p0}, Landroid/webkit/WebChromeClient;-><init>()V
    iput-object p1, p0, Lcom/shilian/linkharvest/MainActivity$Chrome;->outer:Lcom/shilian/linkharvest/MainActivity;
    return-void
.end method

.method public onConsoleMessage(Landroid/webkit/ConsoleMessage;)Z
    .locals 1
    :try_start
    invoke-virtual {p1}, Landroid/webkit/ConsoleMessage;->message()Ljava/lang/String;
    move-result-object v0
    invoke-virtual {p1}, Landroid/webkit/ConsoleMessage;->lineNumber()I
    :try_end
    .catch Ljava/lang/Throwable; {:try_start .. :try_end} :catch_0
    :catch_0
    const/4 v0, 0x1
    return v0
.end method

.method public onProgressChanged(Landroid/webkit/WebView;I)V
    .locals 5
    iget-object v0, p0, Lcom/shilian/linkharvest/MainActivity$Chrome;->outer:Lcom/shilian/linkharvest/MainActivity;
    iget-object v0, v0, Lcom/shilian/linkharvest/MainActivity;->bar:Landroid/view/View;
    if-nez v0, :cond_0
    return-void
    :cond_0
    const/16 v1, 0x64
    if-lt p2, v1, :cond_show
    const/16 v1, 0x8
    invoke-virtual {v0, v1}, Landroid/view/View;->setVisibility(I)V
    return-void
    :cond_show
    const/4 v1, 0x0
    invoke-virtual {v0, v1}, Landroid/view/View;->setVisibility(I)V

    invoke-virtual {v0}, Landroid/view/View;->getLayoutParams()Landroid/view/ViewGroup$LayoutParams;
    move-result-object v1
    check-cast v1, Landroid/widget/FrameLayout$LayoutParams;
    invoke-virtual {p1}, Landroid/webkit/WebView;->getWidth()I
    move-result v2
    if-gtz v2, :cond_w
    invoke-virtual {p1}, Landroid/webkit/WebView;->getMeasuredWidth()I
    move-result v2
    :cond_w
    if-gtz v2, :cond_w2
    const/16 v2, 0x2d0
    :cond_w2
    mul-int/2addr v2, p2
    div-int/lit8 v2, v2, 0x64
    iget v3, v1, Landroid/widget/FrameLayout$LayoutParams;->width:I
    if-eq v3, v2, :cond_ret
    iput v2, v1, Landroid/widget/FrameLayout$LayoutParams;->width:I
    invoke-virtual {v0, v1}, Landroid/view/View;->setLayoutParams(Landroid/view/ViewGroup$LayoutParams;)V
    :cond_ret
    return-void
.end method

.method public onGeolocationPermissionsShowPrompt(Ljava/lang/String;Landroid/webkit/GeolocationPermissions$Callback;)V
    .locals 2
    const/4 v0, 0x0
    const/4 v1, 0x1
    invoke-interface {p2, p1, v0, v1}, Landroid/webkit/GeolocationPermissions$Callback;->invoke(Ljava/lang/String;ZZ)V
    return-void
.end method
