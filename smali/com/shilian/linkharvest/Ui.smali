.class public Lcom/shilian/linkharvest/Ui;
.super Ljava/lang/Object;
.implements Ljava/lang/Runnable;

.field public web:Landroid/webkit/WebView;
.field public js:Ljava/lang/String;
.field public act:Landroid/app/Activity;
.field public toast:Ljava/lang/String;

.method public constructor <init>()V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    return-void
.end method

.method public run()V
    .locals 4
    iget-object v0, p0, Lcom/shilian/linkharvest/Ui;->toast:Ljava/lang/String;
    if-eqz v0, :cond_js
    iget-object v1, p0, Lcom/shilian/linkharvest/Ui;->act:Landroid/app/Activity;
    if-eqz v1, :cond_js
    const/4 v2, 0x0
    invoke-static {v1, v0, v2}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;
    move-result-object v0
    invoke-virtual {v0}, Landroid/widget/Toast;->show()V
    :cond_js
    iget-object v0, p0, Lcom/shilian/linkharvest/Ui;->web:Landroid/webkit/WebView;
    if-eqz v0, :cond_end
    iget-object v1, p0, Lcom/shilian/linkharvest/Ui;->js:Ljava/lang/String;
    if-eqz v1, :cond_end
    const/4 v2, 0x0
    invoke-virtual {v0, v1, v2}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V
    :cond_end
    return-void
.end method

.method public static post(Landroid/webkit/WebView;Ljava/lang/String;)V
    .locals 2
    if-nez p0, :cond_0
    return-void
    :cond_0
    new-instance v0, Lcom/shilian/linkharvest/Ui;
    invoke-direct {v0}, Lcom/shilian/linkharvest/Ui;-><init>()V
    iput-object p0, v0, Lcom/shilian/linkharvest/Ui;->web:Landroid/webkit/WebView;
    iput-object p1, v0, Lcom/shilian/linkharvest/Ui;->js:Ljava/lang/String;
    invoke-virtual {p0, v0}, Landroid/webkit/WebView;->post(Ljava/lang/Runnable;)Z
    return-void
.end method

.method public static toastOn(Landroid/app/Activity;Ljava/lang/String;)V
    .locals 2
    if-nez p0, :cond_0
    return-void
    :cond_0
    new-instance v0, Lcom/shilian/linkharvest/Ui;
    invoke-direct {v0}, Lcom/shilian/linkharvest/Ui;-><init>()V
    iput-object p0, v0, Lcom/shilian/linkharvest/Ui;->act:Landroid/app/Activity;
    iput-object p1, v0, Lcom/shilian/linkharvest/Ui;->toast:Ljava/lang/String;
    invoke-virtual {p0, v0}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V
    return-void
.end method
