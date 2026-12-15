-- v3 : icônes de catégories, rendez-vous (= événements typés). Run after 002_v2.sql.

alter table budget_categories rename column emoji to icon;
alter table budget_categories alter column icon set default 'pricetag-outline';
update budget_categories set icon = case name
  when 'Logement' then 'home-outline' when 'Courses' then 'cart-outline'
  when 'Transport' then 'car-outline' when 'Énergie' then 'flash-outline'
  when 'Abonnements' then 'phone-portrait-outline' when 'Sorties' then 'wine-outline'
  when 'Santé' then 'medkit-outline' when 'Vacances' then 'airplane-outline'
  when 'Cadeaux' then 'gift-outline' when 'Épargne' then 'trending-up-outline'
  else 'pricetag-outline' end;

-- Un rendez-vous est un événement avec un type : il apparaît aussi dans l'agenda.
alter table events add column kind text; -- null = événement simple
alter table events add column place text;
alter table events add column notes text;
