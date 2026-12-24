package semicoloncolonel.mobilestream.patches.amazon.ads

import app.morphe.patcher.extensions.InstructionExtensions.addInstructions
import app.morphe.patcher.patch.bytecodePatch
import semicoloncolonel.mobilestream.patches.amazon.shared.Constants

private const val HELPER = "Lsemicoloncolonel/mobilestream/extension/shared/misc/FamilyShopping;"

private fun shoppingPatch(title: String, summary: String, entry: String) = bytecodePatch(
    name = title,
    description = summary,
) {
    category("Interface")
    compatibleWith(Constants.COMPATIBILITY)
    extendWith("extensions/extension.mpe")
    execute {
        listOf(PageCommitVisibleFingerprint, PageFinishedFingerprint).forEach {
            it.method.addInstructions(
                0,
                "invoke-static/range { p1 .. p1 }, $HELPER->$entry(Landroid/webkit/WebView;)V",
            )
        }
    }
}

@Suppress("unused")
val largeTextPatch = shoppingPatch(
    "Large text layout", "Wrap long titles and widen narrow Amazon US results.", "layout"
)

@Suppress("unused")
val askDrewPatch = shoppingPatch(
    "Shopping assistant", "Share products and the selected cart by text. Set the recipient on first use.", "share"
)

@Suppress("unused")
val simpleShoppingPatch = shoppingPatch(
    "Simple browsing", "Hide shopping extras and the labeled bottom menu tab.", "simple"
)
