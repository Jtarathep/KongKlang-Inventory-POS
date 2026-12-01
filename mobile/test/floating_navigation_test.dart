import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kongklang_mobile/ui/kk_ui.dart';

void main() {
  testWidgets(
    'floating lens follows each selected destination at phone widths',
    (tester) async {
      tester.view.physicalSize = const Size(320, 640);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      var selected = 0;
      const labels = ['หน้าหลัก', 'สินค้า', 'KK AI', 'คลัง', 'ตั้งค่า'];
      const icons = [
        Icons.home_rounded,
        Icons.inventory_2_rounded,
        Icons.auto_awesome_rounded,
        Icons.warehouse_rounded,
        Icons.settings_rounded,
      ];

      Widget app() => MaterialApp(
        home: Scaffold(
          bottomNavigationBar: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14),
            child: GlassNavigation(
              labels: labels,
              icons: icons,
              selected: selected,
              onSelect: (value) => selected = value,
            ),
          ),
        ),
      );

      await tester.pumpWidget(app());
      for (var index = 0; index < labels.length; index++) {
      await tester.tap(find.text(labels[index]));
        await tester.pumpWidget(app());
        await tester.pumpAndSettle();
        expect(selected, index);
        expect(tester.takeException(), isNull);
      }
    },
  );
}
