.class public Lcom/shilian/linkharvest/MainActivity$Insets;
.super Ljava/lang/Object;
.implements Landroid/view/View$OnApplyWindowInsetsListener;

.field final synthetic outer:Lcom/shilian/linkharvest/MainActivity;

.method public constructor <init>(Lcom/shilian/linkharvest/MainActivity;)V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lcom/shilian/linkharvest/MainActivity$Insets;->outer:Lcom/shilian/linkharvest/MainActivity;
    return-void
.end method

.method public onApplyWindowInsets(Landroid/view/View;Landroid/view/WindowInsets;)Landroid/view/WindowInsets;
    .locals 8
    sget v0, Landroid/os/Build$VERSION;->SDK_INT:I
    const/16 v1, 0x1e
    if-ge v0, v1, :cond_ret
    return-object p2
    :cond_ret
    invoke-virtual {p2}, Landroid/view/WindowInsets;->getInsets()Landroid/graphics/Insets;
    move-result-object v0
    iget v1, v0, Landroid/graphics/Insets;->top:I
    iget v2, v0, Landroid/graphics/Insets;->bottom:I
    iget v3, v0, Landroid/graphics/Insets;->left:I
    iget v4, v0, Landroid/graphics/Insets;->right:I
    invoke-virtual {p1, v3, v1, v4, v2}, Landroid/view/View;->setPadding(IIII)V
    return-object p2
.end method
